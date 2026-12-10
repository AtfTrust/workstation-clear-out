import { describe, expect, it } from "vitest";
import trinketsJson from "../assets/configs/trinkets.json";
import ch1LevelsJson from "../assets/levels/ch1.json";
import ch5LevelsJson from "../assets/levels/ch5.json";
import type { AsciiLevelConfig, TrinketConfig } from "../src/configs/types";
import { type ShapeMaskId, buildConstructiveLevel } from "../src/core/constructive-builder";
import { generateDailyDesk } from "../src/core/daily";
import { countAllWaveItems, parseAsciiLevel } from "../src/core/level-parser";
import {
  CHAPTER_TITLES,
  applyLevelVictoryToSave,
  claimTrinketChoice,
  computeStageStars,
  computeWorkClockStatus,
  consumePropFromSave,
  getStageProgressForIndex,
  grantPropToSave,
  movePlacedTrinket,
  purchasePropWithCoins,
  upgradeWorkstationInSave,
} from "../src/core/meta";
import { SeededPRNG } from "../src/core/prng/seeded-prng";
import {
  evaluateItemPick,
  extractMagnetTriplet,
  findSmartHintItemIds,
  shuffleDeskItems,
} from "../src/core/rules";
import { createDefaultSaveV2, resolveDualSlotLoad, wrapSaveEnvelope } from "../src/core/save";
import {
  createInitialSession,
  exportSessionTelemetry,
  getEffectiveTrayCapacity,
  reduceSession,
  replayActionLog,
} from "../src/core/session-reducer";
import { auditLevelDifficulty, simulateBotWinStats, solveLevel } from "../src/core/solver";
import { EXPANDED_TRAY_CAPACITY, insertIntoTray } from "../src/core/tray/tray-machine";

const SAMPLE_STACK_LEVEL: AsciiLevelConfig = {
  id: "test-stack",
  index: 0,
  chapter: 2,
  stageNumber: 1,
  title: "叠层测试",
  adProtected: false,
  cols: 3,
  rows: 3,
  layers: [
    ["A A .", ". B? .", "B . B"],
    ["A .", ". Z1"],
  ],
  legend: { A: "coffee_cup", B: "rubber_duck" },
  difficultyBand: { minBotWinRate: 0.1, maxBotWinRate: 1 },
};

describe("v3.0 Workplace Match-3 Core Engine, Mechanics & Economy", () => {
  it("produces deterministic PRNG sequences", () => {
    const a = new SeededPRNG(20261209);
    const b = new SeededPRNG(20261209);
    expect(a.nextInt(1, 10_000)).toBe(b.nextInt(1, 10_000));
    expect(a.shuffle([1, 2, 3, 4, 5])).toEqual(b.shuffle([1, 2, 3, 4, 5]));
  });

  it("evaluates half-grid multi-layer tile stacking and 3-sheet file folders (A+B+C)", () => {
    const folderCfg: AsciiLevelConfig = {
      id: "test-folder",
      index: 0,
      chapter: 2,
      stageNumber: 4,
      title: "三层档案夹",
      adProtected: false,
      cols: 3,
      rows: 3,
      layers: [["A+B+A B B", "A . .", ". . ."]],
      legend: { A: "coffee_cup", B: "red_stamp" },
      difficultyBand: { minBotWinRate: 0.1, maxBotWinRate: 1 },
    };
    const desk = parseAsciiLevel(folderCfg);
    expect(desk.items.length).toBe(6);

    // Top sheet is f2, middle is f1, bottom is f0
    expect(evaluateItemPick(desk, "item_0_0_0_f2").canPick).toBe(true);
    expect(evaluateItemPick(desk, "item_0_0_0_f1").canPick).toBe(false);
    expect(evaluateItemPick(desk, "item_0_0_0_f0").canPick).toBe(false);

    let s = createInitialSession(folderCfg);
    s = reduceSession(s, { type: "TAP_ITEM", itemId: "item_0_0_0_f2" }).state;
    expect(s.floatingIds.has("item_0_0_0_f1")).toBe(true);
    expect(s.floatingIds.has("item_0_0_0_f0")).toBe(false);
  });

  it("handles urgent rush orders (A!), red-packet bonus, and temporary tray slot sealing on expiry", () => {
    const urgentCfg: AsciiLevelConfig = {
      id: "test-urgent",
      index: 48,
      chapter: 4,
      stageNumber: 49,
      title: "老板塞急件",
      adProtected: false,
      cols: 3,
      rows: 4,
      layers: [
        ["A! B C", "D A B", "C D A", "B C D"],
        ["D .", ". .", ". ."],
      ],
      legend: {
        A: "urgent_contract",
        B: "red_stamp",
        C: "coffee_cup",
        D: "boba_tea",
      },
      difficultyBand: { minBotWinRate: 0.1, maxBotWinRate: 1 },
    };
    // Make D have 3 total: layer 0 has 3 D's + layer 1 has 1 D -> adjust layer 0 to have 2 D's so D=3!
    const balancedUrgentCfg: AsciiLevelConfig = {
      ...urgentCfg,
      layers: [
        ["A! B C", "D A B", "C D A", "B C ."],
        ["D .", ". .", ". ."],
      ],
    };

    let s = createInitialSession(balancedUrgentCfg);
    expect(s.desk.items.find((i) => i.id === "item_0_0_0")?.urgentSteps).toBe(-8);

    // Uncover it by picking item_1_1_1 -> activates urgent countdown (8 steps)
    const uncov = reduceSession(s, { type: "TAP_ITEM", itemId: "item_1_1_1" });
    s = uncov.state;
    expect(uncov.events.some((e) => e.type === "URGENT_ACTIVATED")).toBe(true);
    expect(s.desk.items.find((i) => i.id === "item_0_0_0")?.urgentSteps).toBe(8);

    // Resolve urgent tile immediately -> +45 red-packet bonus!
    const resolved = reduceSession(s, { type: "TAP_ITEM", itemId: "item_0_0_0" });
    expect(resolved.events.some((e) => e.type === "URGENT_RESOLVED")).toBe(true);
    expect(resolved.state.earnedCoins).toBeGreaterThanOrEqual(45);

    // Now test urgent expiry sealing 1 tray slot for 4 steps
    const expireCfg: AsciiLevelConfig = {
      ...urgentCfg,
      layers: [["A! B B", "B C C", "C D D", "D A A"]],
    };
    let s2 = createInitialSession(expireCfg);
    expect(s2.desk.items.find((i) => i.id === "item_0_0_0")?.urgentSteps).toBe(8);
    const otherIds = s2.desk.items.filter((i) => i.id !== "item_0_0_0").map((i) => i.id);
    let sawSealed = false;
    for (const id of otherIds.slice(0, 9)) {
      const out = reduceSession(s2, { type: "TAP_ITEM", itemId: id });
      s2 = out.state;
      if (out.events.some((e) => e.type === "TRAY_SEALED")) {
        sawSealed = true;
      }
    }
    expect(sawSealed).toBe(true);
    expect(getEffectiveTrayCapacity({ trayCapacity: 7, sealedSlots: 1 })).toBe(6);
  });

  it("awards suite synergy bonus, clutch 6/7 rescue bonus, and multi-wave Boss transitions", () => {
    const bossCfg: AsciiLevelConfig = {
      id: "test-boss",
      index: 15,
      chapter: 1,
      stageNumber: 16,
      title: "晋升战",
      adProtected: false,
      isBoss: true,
      cols: 3,
      rows: 5,
      layers: [["A A A", "B B B", "C C C", "D D D", "E E E"]],
      legend: {
        A: "coffee_cup", // tea_break
        B: "boba_tea", // tea_break
        C: "red_stamp",
        D: "stapler",
        E: "tape_roll",
      },
      extraWaves: [
        {
          layers: [["C C C", "D D D", ". . .", ". . .", ". . ."]],
          legend: { C: "red_stamp", D: "stapler" },
        },
      ],
      difficultyBand: { minBotWinRate: 0.1, maxBotWinRate: 1 },
    };

    expect(countAllWaveItems(bossCfg)).toBe(21);
    let s = createInitialSession(bossCfg);
    expect(s.totalWaves).toBe(2);

    // Put 1 C, 1 D, 1 E, 1 B, and 2 A's into tray = 6/7 slots!
    for (const id of [
      "item_0_0_4",
      "item_0_0_6",
      "item_0_0_8",
      "item_0_0_2",
      "item_0_0_0",
      "item_0_2_0",
    ]) {
      s = reduceSession(s, { type: "TAP_ITEM", itemId: id }).state;
    }
    expect(s.tray.length).toBe(6);

    // 3rd A clears at 6/7 -> CLUTCH_RESCUE!
    const clutchOut = reduceSession(s, { type: "TAP_ITEM", itemId: "item_0_4_0" });
    s = clutchOut.state;
    expect(clutchOut.events.some((e) => e.type === "CLUTCH_RESCUE")).toBe(true);

    // Clear B right after A (both tea_break suite!) -> SUITE_COMBO_BONUS!
    s = reduceSession(s, { type: "TAP_ITEM", itemId: "item_0_2_2" }).state;
    const suiteOut = reduceSession(s, { type: "TAP_ITEM", itemId: "item_0_4_2" });
    s = suiteOut.state;
    expect(suiteOut.events.some((e) => e.type === "SUITE_COMBO_BONUS")).toBe(true);

    // Clear remaining C, D, E in wave 1 using MAGNET -> triggers BOSS_WAVE_ARRIVED!
    s = reduceSession(s, { type: "MAGNET" }).state;
    s = reduceSession(s, { type: "MAGNET" }).state;
    const waveOut = reduceSession(s, { type: "MAGNET" });
    s = waveOut.state;
    expect(waveOut.events.some((e) => e.type === "BOSS_WAVE_ARRIVED")).toBe(true);
    expect(s.waveIndex).toBe(1);

    // Finish wave 2!
    s = reduceSession(s, { type: "MAGNET" }).state;
    const finalOut = reduceSession(s, { type: "MAGNET" });
    expect(finalOut.state.phase).toBe("CLEARED");
  });

  it("groups matching items in tray and supports UNDO, SHUFFLE, MAGNET, EXPAND, REWIND_THREE, and replay", () => {
    let slots = insertIntoTray([], { itemId: "c1", itemType: "coffee_cup" }).slots;
    slots = insertIntoTray(slots, { itemId: "k1", itemType: "red_stamp" }).slots;
    slots = insertIntoTray(slots, { itemId: "c2", itemType: "coffee_cup" }).slots;
    expect(slots.map((s) => s.itemId)).toEqual(["c1", "c2", "k1"]);

    const third = insertIntoTray(slots, { itemId: "c3", itemType: "coffee_cup" });
    expect(third.clearedItemType).toBe("coffee_cup");
    expect(third.slots.map((s) => s.itemId)).toEqual(["k1"]);

    let st = createInitialSession(SAMPLE_STACK_LEVEL);
    st = reduceSession(st, { type: "TAP_ITEM", itemId: "item_1_1_1" }).state;
    st = reduceSession(st, { type: "TAP_ITEM", itemId: "item_0_0_0" }).state;
    const clearOut = reduceSession(st, { type: "TAP_ITEM", itemId: "item_0_2_0" });
    expect(clearOut.events.some((e) => e.type === "CAT_WOKE")).toBe(true);
    expect(clearOut.events.some((e) => e.type === "STICKY_PEELED")).toBe(true);

    const fillCfg: AsciiLevelConfig = {
      id: "test-full",
      index: 5,
      chapter: 1,
      stageNumber: 6,
      title: "满格测试",
      adProtected: false,
      cols: 4,
      rows: 6,
      layers: [["A B C D", "E F G .", "A B C D", "E F G .", "A B C D", "E F G ."]],
      legend: {
        A: "coffee_cup",
        B: "rubber_duck",
        C: "red_stamp",
        D: "desk_cactus",
        E: "earbuds",
        F: "sticky_note",
        G: "wireless_mouse",
      },
      difficultyBand: { minBotWinRate: 0.1, maxBotWinRate: 1 },
    };

    let s = createInitialSession(fillCfg);
    expect(findSmartHintItemIds(s.desk, s.floatingIds, []).length).toBe(3);

    s = reduceSession(s, { type: "SHUFFLE", useFreeQuota: true }).state;
    expect(s.freeShufflesRemaining).toBe(0);
    expect(reduceSession(s, { type: "SHUFFLE", useFreeQuota: true }).events).toEqual([]);
    s = reduceSession(s, { type: "GRANT_AD_SHUFFLE", source: "COMPLETED" }).state;
    expect(s.freeShufflesRemaining).toBe(1);

    s = createInitialSession(fillCfg);
    const tapSeq = [
      "item_0_0_0",
      "item_0_2_0",
      "item_0_4_0",
      "item_0_6_0",
      "item_0_0_2",
      "item_0_2_2",
      "item_0_4_2",
    ];
    for (const id of tapSeq.slice(0, 3)) {
      s = reduceSession(s, { type: "TAP_ITEM", itemId: id }).state;
    }
    s = reduceSession(s, { type: "UNDO", useFreeQuota: true }).state;
    expect(s.tray.length).toBe(2);

    for (const id of tapSeq.slice(2)) {
      s = reduceSession(s, { type: "TAP_ITEM", itemId: id }).state;
    }
    expect(s.phase).toBe("BOX_FULL");

    const expanded = reduceSession(s, { type: "EXPAND" }).state;
    expect(expanded.trayCapacity).toBe(EXPANDED_TRAY_CAPACITY);
    expect(expanded.phase).toBe("PLAYING");
    expect(reduceSession(expanded, { type: "EXPAND" }).events).toEqual([]);

    s = reduceSession(s, { type: "REWIND_THREE", source: "COMPLETED" }).state;
    expect(s.phase).toBe("PLAYING");
    expect(s.tray.length).toBe(4);

    s = reduceSession(s, { type: "MAGNET" }).state;
    s = reduceSession(s, { type: "EXPAND" }).state;
    s = reduceSession(s, { type: "SHUFFLE", useFreeQuota: false }).state;
    const replayed = replayActionLog(fillCfg, s.actionLog);
    expect(replayed.tray).toEqual(s.tray);
    expect(replayed.trayCapacity).toBe(EXPANDED_TRAY_CAPACITY);
  });

  it("constructs all 6 irregular board shapes and multi-wave levels with 100% DFS solvability", () => {
    const shapes: readonly ShapeMaskId[] = [
      "standard",
      "keyboard",
      "coffee",
      "twin_towers",
      "courtyard",
      "cat_face",
    ];
    for (const [idx, shape] of shapes.entries()) {
      const extra =
        idx === 5
          ? {
              extraWaveSpecs: [
                {
                  cols: 6,
                  rows: 6,
                  layerCount: 3,
                  triplets: 12,
                  typeCount: 8,
                  obstacles: [] as const,
                  stickyCount: 1,
                  interleaveWidth: 2,
                  chainDepthBias: 0.5,
                  seed: 999,
                },
              ],
            }
          : {};
      const built = buildConstructiveLevel({
        id: `shape-${shape}`,
        index: idx,
        chapter: 4,
        stageNumber: idx + 1,
        title: shape,
        adProtected: false,
        isBoss: idx === 5,
        parTimeSec: 120,
        shapeMask: shape,
        cols: 6,
        rows: 6,
        layerCount: 4,
        triplets: 14,
        typeCount: 10,
        preferredSuites: ["paperwork", "tea_break"],
        obstacles: ["Z2"],
        stickyCount: 2,
        folderCount: 1,
        urgentCount: 2,
        interleaveWidth: (idx % 5) + 1,
        mixRatio: 0.6,
        chainDepthBias: 0.7,
        seed: 101 + idx * 37,
        ...extra,
      });
      expect(built).not.toBeNull();
      if (built) {
        expect(solveLevel(built).solvable).toBe(true);
        const sim = simulateBotWinStats(built, 12);
        expect(sim.weightedWinRate).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it("manages 18:00 work clock, 1-3 stars, salary coins, prop inventory, workstation tiers, and save migration", () => {
    const calm = computeWorkClockStatus(30_000, 120);
    expect(calm.phase).toBe("calm");
    expect(calm.clockText.startsWith("17:")).toBe(true);

    const rush = computeWorkClockStatus(105_000, 120);
    expect(rush.phase).toBe("rush");
    expect(rush.remainingSec).toBe(15);

    const over = computeWorkClockStatus(140_000, 120);
    expect(over.phase).toBe("overtime");
    expect(over.clockText.startsWith("18:")).toBe(true);

    expect(computeStageStars(80_000, 120, 0)).toBe(3);
    expect(computeStageStars(140_000, 120, 1)).toBe(2);
    expect(computeStageStars(220_000, 120, 2)).toBe(1);

    let save = {
      ...createDefaultSaveV2(),
      coins: 2000,
      inventory: { undo: 1, shuffle: 0, magnet: 0, expand: 0 },
    };
    const c1 = consumePropFromSave(save, "undo");
    expect(c1.ok).toBe(true);
    expect(c1.nextSave.inventory.undo).toBe(0);
    expect(consumePropFromSave(c1.nextSave, "undo").ok).toBe(false);

    save = grantPropToSave(c1.nextSave, "magnet", 2);
    expect(save.inventory.magnet).toBe(2);

    const bought = purchasePropWithCoins(save, "expand");
    expect(bought.ok).toBe(true);
    expect(bought.nextSave.inventory.expand).toBe(1);
    expect(purchasePropWithCoins({ ...save, coins: 10 }, "expand").ok).toBe(false);

    const up1 = upgradeWorkstationInSave(bought.nextSave);
    expect(up1.ok).toBe(true);
    expect(up1.nextTier).toBe(2);
    const up2 = upgradeWorkstationInSave({ ...up1.nextSave, coins: 3000 });
    const up3 = upgradeWorkstationInSave(up2.nextSave);
    expect(up3.nextSave.workstationTier).toBe(4);
    expect(upgradeWorkstationInSave(up3.nextSave).ok).toBe(false);
    expect(upgradeWorkstationInSave({ ...createDefaultSaveV2(), coins: 10 }).ok).toBe(false);

    const legacySlot = wrapSaveEnvelope(
      {
        ...createDefaultSaveV2(),
        unlockedLevelIndex: 12,
        placedTrinkets: [{ id: "keycap" as unknown as "red_stamp", xRatio: 0.4, yRatio: 0.6 }],
      },
      7,
    );
    const loaded = resolveDualSlotLoad(legacySlot, "{corrupt", "");
    expect(loaded.save.placedTrinkets[0]?.id).toBe("red_stamp");

    const v1Migrated = resolveDualSlotLoad(
      "",
      "",
      JSON.stringify({ schemaVersion: 1, highestUnlockedLevel: 6, soundEnabled: false }),
    );
    expect(v1Migrated.save.unlockedLevelIndex).toBe(5);
    expect(v1Migrated.save.coins).toBeGreaterThan(260);
  });

  it("verifies 72-tile Daily Bounty, Boss promotion rewards, and parser/edge invariants", () => {
    const d1 = generateDailyDesk("2026-12-09");
    expect(d1.optimalSteps).toBe(72);
    expect(solveLevel(d1.config).solvable).toBe(true);

    const levels = [
      ...(ch1LevelsJson as unknown as AsciiLevelConfig[]),
      ...(ch5LevelsJson as unknown as AsciiLevelConfig[]),
    ];
    const trinkets = trinketsJson as unknown as TrinketConfig[];
    const boss16 = levels[15];
    if (!boss16) throw new Error("missing stage-016");

    let save = createDefaultSaveV2();
    const vic = applyLevelVictoryToSave(save, boss16, levels, trinkets, null, 81, 90_000, 120, 0);
    expect(vic.bossGiftGranted).toBe(true);
    expect(vic.starsEarned).toBe(3);
    expect(vic.triggeredClockOut).toBe(true);
    expect(vic.nextSave.bestStarsByLevel[boss16.id]).toBe(3);

    const chosen = vic.nextSave.pendingTrinketChoices[0] ?? "rubber_duck";
    save = claimTrinketChoice(vic.nextSave, chosen, trinkets);
    save = movePlacedTrinket(save, chosen, 0.55, 0.7);
    expect(save.placedTrinkets.find((t) => t.id === chosen)).toEqual({
      id: chosen,
      xRatio: 0.55,
      yRatio: 0.7,
    });

    expect(getStageProgressForIndex(levels, 3, 3).chapterTitle).toBe(CHAPTER_TITLES[1]);
    expect(getStageProgressForIndex([], 0).totalStages).toBe(80);

    const dailyVic = applyLevelVictoryToSave(save, d1.config, levels, trinkets, "2026-12-09", 72);
    expect(dailyVic.nextSave.dailyBestStepsByDate["2026-12-09"]).toBe(72);

    const finalBoss = (ch5LevelsJson as unknown as AsciiLevelConfig[])[15];
    if (!finalBoss) throw new Error("missing stage-080");
    const audit = auditLevelDifficulty(finalBoss, 20);
    expect(audit.solvable).toBe(true);
    expect(audit.totalItems).toBe(189);

    expect(() => parseAsciiLevel({ ...finalBoss, layers: [] })).toThrow();
    expect(() => parseAsciiLevel({ ...finalBoss, rows: 99 })).toThrow();
    expect(() => parseAsciiLevel({ ...finalBoss, cols: 99 })).toThrow();
    expect(() =>
      parseAsciiLevel({ ...finalBoss, cols: 2, rows: 2, layers: [["A A", ". ."]], extraWaves: [] }),
    ).toThrow();
    expect(() =>
      parseAsciiLevel({ ...finalBoss, cols: 3, rows: 1, layers: [["A A Z?"]], extraWaves: [] }),
    ).toThrow();

    const obsCfg: AsciiLevelConfig = {
      id: "obs-test",
      index: 4,
      chapter: 1,
      stageNumber: 5,
      title: "障碍",
      adProtected: false,
      cols: 3,
      rows: 3,
      layers: [
        ["A . .", ". . .", "A A ."],
        ["# @", ". ."],
      ],
      legend: { A: "coffee_cup" },
      difficultyBand: { minBotWinRate: 0, maxBotWinRate: 1 },
    };
    const obsDesk = parseAsciiLevel(obsCfg);
    expect(evaluateItemPick(obsDesk, "missing").canPick).toBe(false);
    expect(shuffleDeskItems({ ...obsDesk, items: obsDesk.items.slice(0, 1) }, 1).items.length).toBe(
      1,
    );
    expect(extractMagnetTriplet({ ...obsDesk, items: [] }, [], new Set())).toBeNull();

    let s = createInitialSession(obsCfg, 100_000);
    s = reduceSession(s, { type: "TICK_ELAPSED", deltaMs: 90_000 }).state;
    s = reduceSession(s, { type: "GRANT_AD_UNDOS", source: "COMPLETED" }).state;
    expect(exportSessionTelemetry(s).threeMinActiveReached).toBe(true);
    expect(replayActionLog(obsCfg, ["AD_UNDO", "AD_SHUFFLE", "UNKNOWN"]).freeUndosRemaining).toBe(
      4,
    );
  });

  it("covers all defensive save-sanitization, hint-tier, interleave-dup, and repeat-settlement branches", () => {
    // 1. SeededPRNG edge branches
    const zPrng = new SeededPRNG(0);
    expect(zPrng.nextInt(7, 7)).toBe(7);
    expect(() => zPrng.pick([])).toThrow();

    // 2. Constructive builder duplicate-key interleaving (typeCount=3, widths 1..5) & overflow
    expect(
      buildConstructiveLevel({
        id: "ovf",
        index: 0,
        chapter: 1,
        stageNumber: 1,
        title: "ovf",
        adProtected: true,
        cols: 3,
        rows: 3,
        layerCount: 1,
        triplets: 8,
        typeCount: 3,
        obstacles: [],
        stickyCount: 0,
        interleaveWidth: 2,
        chainDepthBias: 0.5,
        seed: 1,
      }),
    ).toBeNull();

    for (const w of [1, 2, 3, 4, 5]) {
      const lowType = buildConstructiveLevel({
        id: `dup-${w}`,
        index: w,
        chapter: 1,
        stageNumber: w,
        title: "dup",
        adProtected: true,
        cols: 6,
        rows: 6,
        layerCount: 3,
        triplets: 12,
        typeCount: 3,
        obstacles: [],
        stickyCount: 0,
        interleaveWidth: w,
        mixRatio: 1.0,
        chainDepthBias: 0.4,
        seed: 77 + w,
      });
      expect(lowType).not.toBeNull();
    }

    // 3. Smart hint & magnet branches (2 in tray, 1 in tray+2 on board, 1 in tray+1 on board, top fallback, empty)
    const hintDesk = parseAsciiLevel({
      id: "hint-b",
      index: 0,
      chapter: 1,
      stageNumber: 1,
      title: "hint",
      adProtected: true,
      cols: 3,
      rows: 3,
      layers: [["A A A", "B B B", "C C C"]],
      legend: { A: "coffee_cup", B: "red_stamp", C: "boba_tea" },
      difficultyBand: { minBotWinRate: 1, maxBotWinRate: 1 },
    });
    expect(
      findSmartHintItemIds(hintDesk, new Set(["item_0_0_0"]), ["coffee_cup", "coffee_cup"]),
    ).toEqual(["item_0_0_0"]);
    expect(
      findSmartHintItemIds(hintDesk, new Set(["item_0_0_0", "item_0_2_0"]), ["coffee_cup"]),
    ).toEqual(["item_0_0_0", "item_0_2_0"]);
    expect(findSmartHintItemIds(hintDesk, new Set(["item_0_0_0"]), ["coffee_cup"])).toEqual([
      "item_0_0_0",
    ]);
    expect(findSmartHintItemIds(hintDesk, new Set(["item_0_0_0"]), ["rubber_duck"])).toEqual([
      "item_0_0_0",
    ]);
    expect(findSmartHintItemIds(hintDesk, new Set(), [])).toEqual([]);

    expect(
      extractMagnetTriplet(
        hintDesk,
        [
          { itemId: "t1", itemType: "coffee_cup" },
          { itemId: "t2", itemType: "coffee_cup" },
        ],
        new Set(["item_0_0_0"]),
      )?.removedDeskItems.length,
    ).toBe(1);
    expect(
      extractMagnetTriplet(
        hintDesk,
        [{ itemId: "t1", itemType: "red_stamp" }],
        new Set(["item_0_0_2"]),
      )?.removedDeskItems.length,
    ).toBe(2);

    // 4. Save sanitization & dual-slot branches
    const rawPartialObj = {
      schemaVersion: 2,
      unlockedLevelIndex: "bad",
      completedLevelIds: ["stage-001", 123],
      bestStarsByLevel: { "stage-001": 3, bad: 9 },
      inventory: null,
      workstationTier: 3,
      placedTrinkets: [null, { id: "unknown_x", xRatio: 0.5, yRatio: 0.5 }],
      pendingTrinketChoices: ["keycap", "bad_item"],
      dailyBestStepsByDate: { "2026-12-01": 60, bad: -3 },
      activeSession: { levelId: "stage-001", dailyDate: "2026-12-01", actionLog: ["TAP:x", 99] },
    };
    const rawJson = JSON.stringify(rawPartialObj);
    let hash = 0x811c9dc5;
    for (let i = 0; i < rawJson.length; i += 1) {
      hash ^= rawJson.charCodeAt(i);
      hash = Math.imul(hash, 0x01000193);
    }
    const manualEnv = JSON.stringify({ seq: 9, checksum: hash >>> 0, payloadJson: rawJson });
    const olderEnv = wrapSaveEnvelope(createDefaultSaveV2(), 2);

    expect(resolveDualSlotLoad(olderEnv, manualEnv, "").seq).toBe(9);
    expect(resolveDualSlotLoad("", manualEnv, "").save.workstationTier).toBe(3);
    expect(resolveDualSlotLoad("", manualEnv, "").save.pendingTrinketChoices).toEqual([
      "red_stamp",
    ]);
    expect(resolveDualSlotLoad('{"seq":1,"checksum":1,"payloadJson":"{}"}', "", "").seq).toBe(0);
    expect(
      resolveDualSlotLoad(
        "",
        "",
        JSON.stringify({
          highestUnlockedLevel: "bad",
          lastFreeFallbackDate: "2026-12-09",
          freeFallbackUsedCount: 1,
          cumulativeActiveMs: 5000,
          vibrationEnabled: false,
        }),
      ).save.vibrationEnabled,
    ).toBe(false);
    expect(resolveDualSlotLoad("", "", "{bad_json").seq).toBe(0);

    // 5. Repeat campaign & daily victory + full trinket collection branches
    const levels = ch1LevelsJson as unknown as AsciiLevelConfig[];
    const trinkets = trinketsJson as unknown as TrinketConfig[];
    const st1 = levels[0];
    if (!st1) throw new Error("missing stage-001");
    const vFirst = applyLevelVictoryToSave(createDefaultSaveV2(), st1, levels, trinkets, null, 21);
    const vRepeat = applyLevelVictoryToSave(vFirst.nextSave, st1, levels, trinkets, null, 21);
    expect(vRepeat.baseSalary).toBe(35);

    const dFirst = applyLevelVictoryToSave(
      vRepeat.nextSave,
      st1,
      levels,
      trinkets,
      "2026-12-10",
      75,
    );
    const dSecond = applyLevelVictoryToSave(
      dFirst.nextSave,
      st1,
      levels,
      trinkets,
      "2026-12-10",
      66,
    );
    expect(dSecond.nextSave.dailyBestStepsByDate["2026-12-10"]).toBe(66);

    const fullTrinketSave = {
      ...createDefaultSaveV2(),
      placedTrinkets: trinkets.map((t) => ({ id: t.id, xRatio: 0.5, yRatio: 0.6 })),
    };
    const st3 = levels[2];
    if (!st3) throw new Error("missing stage-003");
    const fullVic = applyLevelVictoryToSave(fullTrinketSave, st3, levels, trinkets, null, 39);
    expect(fullVic.triggeredClockOut).toBe(false);
    expect(claimTrinketChoice(fullTrinketSave, "coffee_cup", trinkets).placedTrinkets.length).toBe(
      24,
    );
  });
});
