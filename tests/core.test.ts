import { describe, expect, it } from "vitest";
import trinketsJson from "../assets/configs/trinkets.json";
import ch1LevelsJson from "../assets/levels/ch1.json";
import ch5LevelsJson from "../assets/levels/ch5.json";
import type { AsciiLevelConfig, TrinketConfig } from "../src/configs/types";
import { buildConstructiveLevel } from "../src/core/constructive-builder";
import { generateDailyDesk } from "../src/core/daily";
import { parseAsciiLevel } from "../src/core/level-parser";
import {
  CHAPTER_TITLES,
  applyLevelVictoryToSave,
  claimTrinketChoice,
  getStageProgressForIndex,
  movePlacedTrinket,
} from "../src/core/meta";
import { SeededPRNG } from "../src/core/prng/seeded-prng";
import {
  evaluateItemPick,
  findSmartHintItemIds,
  listFloatingItemIds,
  shuffleDeskItems,
} from "../src/core/rules";
import { createDefaultSaveV2, resolveDualSlotLoad, wrapSaveEnvelope } from "../src/core/save";
import {
  createInitialSession,
  exportSessionTelemetry,
  reduceSession,
  replayActionLog,
} from "../src/core/session-reducer";
import { auditLevelDifficulty, solveLevel } from "../src/core/solver";
import { insertIntoTray } from "../src/core/tray/tray-machine";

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

describe("Core arrow-free multi-layer Match-3 rules & 100-stage progression", () => {
  it("produces deterministic PRNG sequences", () => {
    const a = new SeededPRNG(20261209);
    const b = new SeededPRNG(20261209);
    expect(a.nextInt(1, 10_000)).toBe(b.nextInt(1, 10_000));
    expect(a.shuffle([1, 2, 3, 4, 5])).toEqual(b.shuffle([1, 2, 3, 4, 5]));
  });

  it("evaluates half-grid multi-layer tile stacking without arrows", () => {
    const stage02 = (ch1LevelsJson as unknown as AsciiLevelConfig[])[1];
    if (!stage02) throw new Error("missing stage-002");
    const desk = parseAsciiLevel(stage02);
    expect(desk.items.length).toBe(18);

    const blocked = evaluateItemPick(desk, "item_0_0_0");
    expect(blocked.canPick).toBe(false);
    expect(blocked.blockerItemIds).toContain("item_1_1_1");

    const uncovered = listFloatingItemIds(desk);
    expect(uncovered).toContain("item_1_1_1");
    expect(uncovered).toContain("item_1_3_1");
    expect(uncovered).not.toContain("item_0_0_0");
  });

  it("groups matching items in the 7-slot box and clears triplets immediately", () => {
    let slots = insertIntoTray([], { itemId: "c1", itemType: "coffee_cup" }).slots;
    slots = insertIntoTray(slots, { itemId: "k1", itemType: "keycap" }).slots;
    slots = insertIntoTray(slots, { itemId: "c2", itemType: "coffee_cup" }).slots;
    expect(slots.map((s) => s.itemId)).toEqual(["c1", "c2", "k1"]);

    const third = insertIntoTray(slots, { itemId: "c3", itemType: "coffee_cup" });
    expect(third.clearedItemType).toBe("coffee_cup");
    expect(third.slots.map((s) => s.itemId)).toEqual(["k1"]);
  });

  it("wakes sleeping cats on triplet clears and auto-peels mystery sticky notes when uncovered", () => {
    let state = createInitialSession(SAMPLE_STACK_LEVEL);
    expect(state.desk.items.find((i) => i.id === "item_0_2_2")?.stickyCovered).toBe(true);

    state = reduceSession(state, { type: "TAP_ITEM", itemId: "item_1_1_1" }).state;
    state = reduceSession(state, { type: "TAP_ITEM", itemId: "item_0_0_0" }).state;
    const clearOut = reduceSession(state, { type: "TAP_ITEM", itemId: "item_0_2_0" });
    state = clearOut.state;
    expect(clearOut.events.some((e) => e.type === "CAT_WOKE")).toBe(true);
    expect(clearOut.events.some((e) => e.type === "STICKY_PEELED")).toBe(true);
    expect(state.desk.items.find((i) => i.id === "item_0_2_2")?.stickyCovered).toBe(false);

    state = reduceSession(state, { type: "TAP_ITEM", itemId: "item_0_0_4" }).state;
    state = reduceSession(state, { type: "TAP_ITEM", itemId: "item_0_4_4" }).state;
    state = reduceSession(state, { type: "TAP_ITEM", itemId: "item_0_2_2" }).state;
    expect(state.phase).toBe("CLEARED");
  });

  it("supports UNDO, deterministic SHUFFLE, smart HINT, REWIND_THREE, and crash action-log replay", () => {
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
        C: "keycap",
        D: "desk_cactus",
        E: "earbuds",
        F: "sticky_note",
        G: "wireless_mouse",
      },
      difficultyBand: { minBotWinRate: 0.1, maxBotWinRate: 1 },
    };

    let s = createInitialSession(fillCfg);

    const initialHints = findSmartHintItemIds(s.desk, s.floatingIds, []);
    expect(initialHints.length).toBe(3);

    s = reduceSession(s, { type: "SHUFFLE", useFreeQuota: true }).state;
    expect(s.freeShufflesRemaining).toBe(0);
    const blockedShuffle = reduceSession(s, { type: "SHUFFLE", useFreeQuota: true });
    expect(blockedShuffle.events).toEqual([]);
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
    expect(s.tray.length).toBe(3);

    const pairHints = findSmartHintItemIds(
      s.desk,
      s.floatingIds,
      s.tray.map((t) => t.itemType),
    );
    expect(pairHints.length).toBe(2);

    s = reduceSession(s, { type: "UNDO", useFreeQuota: true }).state;
    expect(s.tray.length).toBe(2);
    expect(s.freeUndosRemaining).toBe(1);

    for (const id of tapSeq.slice(2)) {
      s = reduceSession(s, { type: "TAP_ITEM", itemId: id }).state;
    }
    expect(s.phase).toBe("BOX_FULL");
    expect(s.tray.length).toBe(7);

    s = reduceSession(s, { type: "REWIND_THREE", source: "COMPLETED" }).state;
    expect(s.phase).toBe("PLAYING");
    expect(s.tray.length).toBe(4);

    s = reduceSession(s, { type: "SHUFFLE", useFreeQuota: true }).state;
    const replayed = replayActionLog(fillCfg, s.actionLog);
    expect(replayed.tray).toEqual(s.tray);
    expect(replayed.desk.items.map((i) => i.itemType)).toEqual(s.desk.items.map((i) => i.itemType));
    expect(replayed.freeUndosRemaining).toBe(s.freeUndosRemaining);
    expect(replayed.freeShufflesRemaining).toBe(s.freeShufflesRemaining);
  });

  it("constructs 4-way and 5-way interleaved multi-layer pyramids and handles hint fallbacks", () => {
    const overflow = buildConstructiveLevel({
      id: "overflow",
      index: 0,
      chapter: 1,
      stageNumber: 1,
      title: "超限",
      adProtected: true,
      cols: 3,
      rows: 3,
      layerCount: 1,
      triplets: 9,
      typeCount: 3,
      obstacles: [],
      stickyCount: 0,
      interleaveWidth: 1,
      chainDepthBias: 0.5,
      seed: 1,
    });
    expect(overflow).toBeNull();

    for (const width of [1, 2, 4, 5]) {
      for (const types of [2, 6]) {
        const built = buildConstructiveLevel({
          id: `cw-${width}-${types}`,
          index: 10,
          chapter: 2,
          stageNumber: 11,
          title: "构造",
          adProtected: false,
          cols: 5,
          rows: 5,
          layerCount: 3,
          triplets: 10,
          typeCount: types,
          obstacles: ["Z2"],
          stickyCount: 3,
          interleaveWidth: width,
          mixRatio: 0.65,
          chainDepthBias: 0.8,
          seed: 42 + width * 17 + types,
        });
        expect(built).not.toBeNull();
        if (built) {
          expect(solveLevel(built).solvable).toBe(true);
        }
      }
    }

    const tinyDesk = parseAsciiLevel({
      id: "tiny",
      index: 0,
      chapter: 1,
      stageNumber: 1,
      title: "提示",
      adProtected: true,
      cols: 3,
      rows: 3,
      layers: [["A A A", "B B B", ". . ."]],
      legend: { A: "coffee_cup", B: "keycap" },
      difficultyBand: { minBotWinRate: 1, maxBotWinRate: 1 },
    });
    const singlePairHint = findSmartHintItemIds(tinyDesk, new Set(["item_0_0_0"]), ["coffee_cup"]);
    expect(singlePairHint).toEqual(["item_0_0_0"]);
    const topFallbackHint = findSmartHintItemIds(tinyDesk, new Set(["item_0_0_0"]), [
      "rubber_duck",
    ]);
    expect(topFallbackHint).toEqual(["item_0_0_0"]);
    expect(findSmartHintItemIds(tinyDesk, new Set(), [])).toEqual([]);
  });

  it("recovers from corrupted A/B save slots, supports unlockedLevelIndex up to 100, and migrates legacy v1 saves", () => {
    const goodSave = { ...createDefaultSaveV2(), unlockedLevelIndex: 78, bgmEnabled: false };
    const slotA = wrapSaveEnvelope(goodSave, 3);
    const corruptedSlotB = "{corrupted_json!!!";

    const recovered = resolveDualSlotLoad(slotA, corruptedSlotB, "");
    expect(recovered.save.unlockedLevelIndex).toBe(78);
    expect(recovered.save.bgmEnabled).toBe(false);

    const legacyV1 = JSON.stringify({
      schemaVersion: 1,
      highestUnlockedLevel: 6,
      soundEnabled: false,
    });
    const migrated = resolveDualSlotLoad("", "", legacyV1);
    expect(migrated.save.unlockedLevelIndex).toBe(5);
    expect(migrated.save.tutorialCompleted).toBe(true);
    expect(migrated.save.soundEnabled).toBe(false);
    expect(migrated.save.bgmEnabled).toBe(false);
  });

  it("generates 54-tile solver-verified Daily Challenges and 5-chapter milestone trinket rewards", () => {
    const d1 = generateDailyDesk("2026-12-09");
    const d2 = generateDailyDesk("2026-12-09");
    expect(d1.config.layers).toEqual(d2.config.layers);
    expect(d1.optimalSteps).toBe(54);
    expect(solveLevel(d1.config).solvable).toBe(true);

    const levels = [
      ...(ch1LevelsJson as unknown as AsciiLevelConfig[]),
      ...(ch5LevelsJson as unknown as AsciiLevelConfig[]),
    ];
    const trinkets = trinketsJson as unknown as TrinketConfig[];
    const stage03 = levels[2];
    if (!stage03) throw new Error("missing stage-003");
    let save = createDefaultSaveV2();

    const vic = applyLevelVictoryToSave(save, stage03, levels, trinkets, null, 24);
    expect(vic.triggeredClockOut).toBe(true);
    expect(vic.nextSave.pendingTrinketChoices.length).toBe(3);

    const chosen = vic.nextSave.pendingTrinketChoices[0] ?? "rubber_duck";
    save = claimTrinketChoice(vic.nextSave, chosen, trinkets);
    expect(save.placedTrinkets.some((t) => t.id === chosen)).toBe(true);

    save = movePlacedTrinket(save, chosen, 0.55, 0.7);
    const moved = save.placedTrinkets.find((t) => t.id === chosen);
    expect(moved).toEqual({ id: chosen, xRatio: 0.55, yRatio: 0.7 });
    expect(getStageProgressForIndex(levels, 3, 3).stageNumber).toBe(4);
    expect(getStageProgressForIndex(levels, 3, 3).chapterTitle).toBe(CHAPTER_TITLES[1]);
    expect(getStageProgressForIndex([], 0).stageNumber).toBe(1);
    expect(getStageProgressForIndex(levels, 99, 99).allCampaignFinished).toBe(true);

    const dailyVic1 = applyLevelVictoryToSave(save, d1.config, levels, trinkets, "2026-12-09", 54);
    const dailyVic2 = applyLevelVictoryToSave(
      dailyVic1.nextSave,
      d1.config,
      levels,
      trinkets,
      "2026-12-09",
      51,
    );
    expect(dailyVic2.nextSave.dailyBestStepsByDate["2026-12-09"]).toBe(51);
  });

  it("audits 81-tile Ch5 level difficulty, validates parser invariants, and covers edge branches", () => {
    const ch5 = ch5LevelsJson as unknown as AsciiLevelConfig[];
    const stage100 = ch5[19];
    if (!stage100) throw new Error("missing stage-100");

    const audit = auditLevelDifficulty(stage100, 40);
    expect(audit.solvable).toBe(true);
    expect(audit.totalItems).toBe(81);
    expect(audit.botWinRate).toBeGreaterThanOrEqual(0);
    expect(audit.botWinRate).toBeLessThanOrEqual(1);

    expect(() => parseAsciiLevel({ ...stage100, layers: [] })).toThrow();
    expect(() => parseAsciiLevel({ ...stage100, rows: 99 })).toThrow();
    expect(() => parseAsciiLevel({ ...stage100, cols: 99 })).toThrow();
    expect(() =>
      parseAsciiLevel({
        ...stage100,
        cols: 2,
        rows: 2,
        layers: [["A A", ". ."]],
      }),
    ).toThrow();
    expect(() =>
      parseAsciiLevel({
        ...stage100,
        cols: 3,
        rows: 1,
        layers: [["A A X?"]],
      }),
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
    expect(evaluateItemPick(obsDesk, "missing_id").canPick).toBe(false);
    expect(evaluateItemPick(obsDesk, "item_0_0_0").canPick).toBe(false);
    expect(evaluateItemPick(obsDesk, "item_0_0_4").canPick).toBe(true);
    expect(shuffleDeskItems({ ...obsDesk, items: obsDesk.items.slice(0, 1) }, 1).items.length).toBe(
      1,
    );

    const unsolvableObsAudit = auditLevelDifficulty(obsCfg, 8);
    expect(unsolvableObsAudit.solvable).toBe(false);

    let s = createInitialSession(obsCfg, 100_000);
    s = reduceSession(s, { type: "TICK_ELAPSED", deltaMs: 90_000 }).state;
    s = reduceSession(s, { type: "GRANT_AD_UNDOS", source: "COMPLETED" }).state;
    s = reduceSession(s, { type: "TAP_ITEM", itemId: "item_0_0_4" }).state;
    expect(exportSessionTelemetry(s).threeMinActiveReached).toBe(true);

    s = reduceSession(s, { type: "TAP_ITEM", itemId: "item_0_2_4" }).state;
    const finishHint = findSmartHintItemIds(
      { ...s.desk, obstacles: [] },
      new Set(["item_0_0_0"]),
      s.tray.map((t) => t.itemType),
    );
    expect(finishHint).toEqual(["item_0_0_0"]);

    const replayed = replayActionLog(obsCfg, [
      "AD_UNDO",
      "AD_SHUFFLE",
      "TAP:item_0_0_4",
      "UNDO",
      "UNKNOWN_NOOP",
    ]);
    expect(replayed.freeUndosRemaining).toBe(3);
    expect(replayed.freeShufflesRemaining).toBe(2);

    const restarted = reduceSession(s, { type: "RESTART" }).state;
    expect(restarted.stepCount).toBe(0);

    const base = createDefaultSaveV2();
    const older = wrapSaveEnvelope({ ...base, unlockedLevelIndex: 2 }, 4);
    const newer = wrapSaveEnvelope(
      {
        ...base,
        unlockedLevelIndex: 46,
        dailyBestStepsByDate: { "2026-12-09": 51 },
        activeSession: { levelId: "stage-047", dailyDate: null, actionLog: ["TAP:item_0_0_0"] },
      },
      5,
    );
    expect(resolveDualSlotLoad(older, newer, "").save.unlockedLevelIndex).toBe(46);
    expect(resolveDualSlotLoad(newer, older, "").save.unlockedLevelIndex).toBe(46);
    expect(resolveDualSlotLoad("", "", "{invalid_v1").save.unlockedLevelIndex).toBe(0);

    const prng = new SeededPRNG(0);
    expect(prng.nextInt(5, 5)).toBe(5);
    expect(() => prng.pick([])).toThrow();

    const tampered = newer.replace('\\"unlockedLevelIndex\\":46', '\\"unlockedLevelIndex\\":99');
    expect(resolveDualSlotLoad(tampered, "", "").save.unlockedLevelIndex).toBe(0);
    expect(resolveDualSlotLoad('{"seq":1}', "", "").save.unlockedLevelIndex).toBe(0);

    expect(reduceSession(restarted, { type: "UNDO", useFreeQuota: true }).state.stepCount).toBe(0);
    expect(
      reduceSession(restarted, { type: "REWIND_THREE", source: "COMPLETED" }).state.stepCount,
    ).toBe(0);
    expect(reduceSession(restarted, { type: "TAP_ITEM", itemId: "missing" }).events).toEqual([]);
    expect(resolveDualSlotLoad("", "", "").save.unlockedLevelIndex).toBe(0);

    const trinkets = trinketsJson as unknown as TrinketConfig[];
    const allOwned = trinkets.map((t) => ({ id: t.id, xRatio: 0.5, yRatio: 0.6 }));
    const fullSave = { ...base, placedTrinkets: allOwned };
    const endMilestone = applyLevelVictoryToSave(
      fullSave,
      { ...obsCfg, stageNumber: 10 },
      ch1LevelsJson as unknown as AsciiLevelConfig[],
      trinkets,
      null,
      36,
    );
    expect(endMilestone.nextSave.pendingTrinketChoices).toEqual([]);
    expect(claimTrinketChoice(fullSave, "coffee_cup", trinkets).placedTrinkets.length).toBe(12);
  });
});
