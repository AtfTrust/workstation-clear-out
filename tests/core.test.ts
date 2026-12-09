import { describe, expect, it } from "vitest";
import trinketsJson from "../assets/configs/trinkets.json";
import monLevelsJson from "../assets/levels/mon.json";
import type { AsciiLevelConfig, TrinketConfig } from "../src/configs/types";
import { generateDailyDesk } from "../src/core/daily";
import { parseAsciiLevel } from "../src/core/level-parser";
import {
  applyLevelVictoryToSave,
  claimTrinketChoice,
  getClockDisplayForIndex,
  movePlacedTrinket,
} from "../src/core/meta";
import { SeededPRNG } from "../src/core/prng/seeded-prng";
import { evaluateItemSlide, listFloatingItemIds } from "../src/core/rules";
import { createDefaultSaveV2, resolveDualSlotLoad, wrapSaveEnvelope } from "../src/core/save";
import {
  createInitialSession,
  exportSessionTelemetry,
  findAutoCatSwipeCandidate,
  reduceSession,
  replayActionLog,
} from "../src/core/session-reducer";
import { auditLevelDifficulty, solveLevel } from "../src/core/solver";
import { insertIntoTray } from "../src/core/tray/tray-machine";

const SAMPLE_TWIST_LEVEL: AsciiLevelConfig = {
  id: "test-twist",
  index: 0,
  day: "tue",
  clock: "09:00",
  title: "测试桌",
  adProtected: false,
  cols: 4,
  rows: 3,
  layout: ["A^ A^ A^ .", ". B>? Bv Z1", ". . Bv ."],
  legend: { A: "coffee_cup", B: "rubber_duck" },
  difficultyBand: { minBotWinRate: 0.1, maxBotWinRate: 1 },
};

describe("Core single-layer desk rules & reducer", () => {
  it("produces deterministic PRNG sequences", () => {
    const a = new SeededPRNG(20261209);
    const b = new SeededPRNG(20261209);
    expect(a.nextInt(1, 10_000)).toBe(b.nextInt(1, 10_000));
    expect(a.shuffle([1, 2, 3, 4, 5])).toEqual(b.shuffle([1, 2, 3, 4, 5]));
  });

  it("evaluates single-layer ray blocking without multi-layer ambiguity", () => {
    const mon1000 = (monLevelsJson as unknown as AsciiLevelConfig[])[1];
    if (!mon1000) throw new Error("missing mon-1000");
    const desk = parseAsciiLevel(mon1000);
    const blocked = evaluateItemSlide(desk, "item_1_1");
    expect(blocked.canSlide).toBe(false);
    expect(blocked.blockerItemId).toBe("item_2_1");

    const floating = listFloatingItemIds(desk);
    expect(floating).toContain("item_0_0");
    expect(floating).toContain("item_1_2");
    expect(floating).not.toContain("item_1_1");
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

  it("wakes sleeping cats on triplet clears and auto-peels sticky notes when items float", () => {
    let state = createInitialSession(SAMPLE_TWIST_LEVEL);
    // item_1_1 (B>?) is blocked by item_2_1 (Bv) and cat Z1 at (3,1)
    const coveredBefore = state.desk.items.find((i) => i.id === "item_1_1");
    expect(coveredBefore?.stickyCovered).toBe(true);

    // Clear 3 coffee cups -> Z1 cat wakes up!
    state = reduceSession(state, { type: "TAP_ITEM", itemId: "item_0_0" }).state;
    state = reduceSession(state, { type: "TAP_ITEM", itemId: "item_1_0" }).state;
    const clearOut = reduceSession(state, { type: "TAP_ITEM", itemId: "item_2_0" });
    state = clearOut.state;
    expect(clearOut.events.some((e) => e.type === "CAT_WOKE")).toBe(true);

    // Now clear item_2_2 (Bv) and item_2_1 (Bv) -> item_1_1 (B>?) floats right through woken cat cell and peels its sticky note!
    state = reduceSession(state, { type: "TAP_ITEM", itemId: "item_2_2" }).state;
    const peelOut = reduceSession(state, { type: "TAP_ITEM", itemId: "item_2_1" });
    state = peelOut.state;
    expect(peelOut.events.some((e) => e.type === "STICKY_PEELED")).toBe(true);
    const uncovered = state.desk.items.find((i) => i.id === "item_1_1");
    expect(uncovered?.stickyCovered).toBe(false);

    // Only 1 item left and 2 matching ducks in tray -> eligible for signature final cat swipe!
    expect(findAutoCatSwipeCandidate(state)?.id).toBe("item_1_1");
    state = reduceSession(state, {
      type: "TAP_ITEM",
      itemId: "item_1_1",
      swipedByCat: true,
    }).state;
    expect(state.phase).toBe("CLEARED");
  });

  it("supports atomic UNDO, REWIND_THREE on box full, and exact action-log crash replay", () => {
    const fillCfg: AsciiLevelConfig = {
      id: "test-full",
      index: 5,
      day: "mon",
      clock: "14:00",
      title: "满格测试",
      adProtected: false,
      cols: 4,
      rows: 6,
      layout: [
        "A< B< C< D>",
        "E< F< G< .",
        "A< B< C< D>",
        "E< F< G< .",
        "A< B< C< D>",
        "E< F< G< .",
      ],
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
    const sevenDistinct = [
      "item_0_0",
      "item_0_1",
      "item_1_0",
      "item_1_1",
      "item_2_0",
      "item_2_1",
      "item_3_0",
    ];

    // Note: row-wise unlock from left edge: tap (0,0), then (1,0), (2,0), (3,0), (0,1), (1,1), (2,1)
    const tapSeq = [
      "item_0_0",
      "item_1_0",
      "item_2_0",
      "item_3_0",
      "item_0_1",
      "item_1_1",
      "item_2_1",
    ];
    expect(sevenDistinct.length).toBe(7);

    for (const id of tapSeq.slice(0, 3)) {
      s = reduceSession(s, { type: "TAP_ITEM", itemId: id }).state;
    }
    expect(s.tray.length).toBe(3);

    // Undo 1 move using free quota
    s = reduceSession(s, { type: "UNDO", useFreeQuota: true }).state;
    expect(s.tray.length).toBe(2);
    expect(s.freeUndosRemaining).toBe(1);

    // Re-tap item_2_0 and fill up to 7 slots -> BOX_FULL
    for (const id of tapSeq.slice(2)) {
      s = reduceSession(s, { type: "TAP_ITEM", itemId: id }).state;
    }
    expect(s.phase).toBe("BOX_FULL");
    expect(s.tray.length).toBe(7);

    // Rewind 3 steps -> restores 3 items to desk, tray back to 4, phase PLAYING!
    s = reduceSession(s, { type: "REWIND_THREE", source: "COMPLETED" }).state;
    expect(s.phase).toBe("PLAYING");
    expect(s.tray.length).toBe(4);

    // Replay from actionLog matches exact state!
    const replayed = replayActionLog(fillCfg, s.actionLog);
    expect(replayed.tray).toEqual(s.tray);
    expect(replayed.desk.items.length).toBe(s.desk.items.length);
    expect(replayed.freeUndosRemaining).toBe(s.freeUndosRemaining);
  });

  it("recovers from corrupted A/B save slots and migrates legacy v1 saves", () => {
    const goodSave = { ...createDefaultSaveV2(), unlockedLevelIndex: 7 };
    const slotA = wrapSaveEnvelope(goodSave, 3);
    const corruptedSlotB = "{corrupted_json!!!";

    const recovered = resolveDualSlotLoad(slotA, corruptedSlotB, "");
    expect(recovered.save.unlockedLevelIndex).toBe(7);

    const legacyV1 = JSON.stringify({
      schemaVersion: 1,
      highestUnlockedLevel: 6,
      soundEnabled: false,
    });
    const migrated = resolveDualSlotLoad("", "", legacyV1);
    expect(migrated.save.unlockedLevelIndex).toBe(5);
    expect(migrated.save.tutorialCompleted).toBe(true);
    expect(migrated.save.soundEnabled).toBe(false);
  });

  it("generates deterministic, solver-verified Daily Desks and manages workstation trinkets", () => {
    const d1 = generateDailyDesk("2026-12-09");
    const d2 = generateDailyDesk("2026-12-09");
    expect(d1.config.layout).toEqual(d2.config.layout);
    expect(solveLevel(d1.config).solvable).toBe(true);

    const levels = monLevelsJson as unknown as AsciiLevelConfig[];
    const trinkets = trinketsJson as unknown as TrinketConfig[];
    const mon1700 = levels[8];
    if (!mon1700) throw new Error("missing mon-1700");
    let save = createDefaultSaveV2();

    const vic = applyLevelVictoryToSave(save, mon1700, levels, trinkets, null, 24);
    expect(vic.triggeredClockOut).toBe(true);
    expect(vic.nextSave.pendingTrinketChoices.length).toBe(3);

    const chosen = vic.nextSave.pendingTrinketChoices[0] ?? "rubber_duck";
    save = claimTrinketChoice(vic.nextSave, chosen, trinkets);
    expect(save.placedTrinkets.some((t) => t.id === chosen)).toBe(true);

    save = movePlacedTrinket(save, chosen, 0.55, 0.7);
    const moved = save.placedTrinkets.find((t) => t.id === chosen);
    expect(moved).toEqual({ id: chosen, xRatio: 0.55, yRatio: 0.7 });
    expect(getClockDisplayForIndex(levels, 3).clockText).toBe("12:00");
    expect(getClockDisplayForIndex([], 0).dayLabel).toBe("周一");
    expect(getClockDisplayForIndex(levels, 99).allCampaignFinished).toBe(true);

    // Daily victory tracking
    const dailyVic1 = applyLevelVictoryToSave(save, d1.config, levels, trinkets, "2026-12-09", 30);
    const dailyVic2 = applyLevelVictoryToSave(
      dailyVic1.nextSave,
      d1.config,
      levels,
      trinkets,
      "2026-12-09",
      27,
    );
    expect(dailyVic2.nextSave.dailyBestStepsByDate["2026-12-09"]).toBe(27);
  });

  it("audits level difficulty, validates parser invariants, and covers telemetry & save slots", () => {
    const levels = monLevelsJson as unknown as AsciiLevelConfig[];
    const mon1400 = levels[5];
    if (!mon1400) throw new Error("missing mon-1400");

    const audit = auditLevelDifficulty(mon1400, 30);
    expect(audit.solvable).toBe(true);
    expect(audit.botWinRate).toBeGreaterThanOrEqual(0);
    expect(audit.botWinRate).toBeLessThanOrEqual(1);

    // Parser validation invariants
    expect(() => parseAsciiLevel({ ...mon1400, rows: 99 })).toThrow();
    expect(() => parseAsciiLevel({ ...mon1400, cols: 99 })).toThrow();
    expect(() =>
      parseAsciiLevel({
        ...mon1400,
        cols: 2,
        rows: 2,
        layout: ["Av Av", ". ."],
      }),
    ).toThrow();
    expect(() =>
      parseAsciiLevel({
        ...mon1400,
        cols: 3,
        rows: 1,
        layout: ["Av Av B?"],
      }),
    ).toThrow();

    // Obstacle parsing (# and @), missing item evaluation, telemetry, AD_UNDO, TICK_ELAPSED, RESTART
    const obsCfg: AsciiLevelConfig = {
      id: "obs-test",
      index: 4,
      day: "mon",
      clock: "13:00",
      title: "障碍",
      adProtected: false,
      cols: 3,
      rows: 2,
      layout: ["A> # @", "Av Av ."],
      legend: { A: "coffee_cup" },
      difficultyBand: { minBotWinRate: 0, maxBotWinRate: 1 },
    };
    const obsDesk = parseAsciiLevel(obsCfg);
    expect(evaluateItemSlide(obsDesk, "missing_id").canSlide).toBe(false);
    expect(evaluateItemSlide(obsDesk, "item_0_0").canSlide).toBe(false);

    let s = createInitialSession(obsCfg, 100_000);
    s = reduceSession(s, { type: "TICK_ELAPSED", deltaMs: 90_000 }).state;
    s = reduceSession(s, { type: "GRANT_AD_UNDOS", source: "COMPLETED" }).state;
    s = reduceSession(s, { type: "TAP_ITEM", itemId: "item_0_1" }).state;
    expect(exportSessionTelemetry(s).threeMinActiveReached).toBe(true);

    const replayed = replayActionLog(obsCfg, ["AD_UNDO", "TAP:item_0_1", "UNDO"]);
    expect(replayed.freeUndosRemaining).toBe(3);

    const restarted = reduceSession(s, { type: "RESTART" }).state;
    expect(restarted.stepCount).toBe(0);

    // Dual slot comparison when both slots are valid + corrupted checksum/v1 fallback
    const base = createDefaultSaveV2();
    const older = wrapSaveEnvelope({ ...base, unlockedLevelIndex: 2 }, 4);
    const newer = wrapSaveEnvelope(
      {
        ...base,
        unlockedLevelIndex: 6,
        dailyBestStepsByDate: { "2026-12-09": 27 },
        activeSession: { levelId: "mon-1400", dailyDate: null, actionLog: ["TAP:item_0_0"] },
      },
      5,
    );
    expect(resolveDualSlotLoad(older, newer, "").save.unlockedLevelIndex).toBe(6);
    expect(resolveDualSlotLoad(newer, older, "").save.unlockedLevelIndex).toBe(6);
    expect(resolveDualSlotLoad("", "", "{invalid_v1").save.unlockedLevelIndex).toBe(0);

    const prng = new SeededPRNG(0);
    expect(prng.nextInt(5, 5)).toBe(5);
    expect(() => prng.pick([])).toThrow();

    // Cover tampered checksum, invalid schemaVersion, empty undo, quota-exhausted undo, and all-owned trinkets
    const tampered = newer.replace('\\"unlockedLevelIndex\\":6', '\\"unlockedLevelIndex\\":9');
    expect(resolveDualSlotLoad(tampered, "", "").save.unlockedLevelIndex).toBe(0);
    expect(resolveDualSlotLoad('{"seq":1}', "", "").save.unlockedLevelIndex).toBe(0);

    const emptyUndo = reduceSession(restarted, { type: "UNDO", useFreeQuota: true }).state;
    expect(emptyUndo.stepCount).toBe(0);
    const emptyRewind = reduceSession(restarted, {
      type: "REWIND_THREE",
      source: "COMPLETED",
    }).state;
    expect(emptyRewind.stepCount).toBe(0);
    expect(reduceSession(restarted, { type: "TAP_ITEM", itemId: "missing" }).events).toEqual([]);
    expect(resolveDualSlotLoad("", "", "").save.unlockedLevelIndex).toBe(0);
    expect(
      resolveDualSlotLoad(
        wrapSaveEnvelope(
          {
            ...base,
            placedTrinkets: "bad" as unknown as never,
            dailyBestStepsByDate: null as unknown as never,
          },
          1,
        ),
        "",
        "",
      ).save.placedTrinkets.length,
    ).toBe(1);

    const tueLevels: AsciiLevelConfig[] = [{ ...obsCfg, day: "tue", index: 0 }];
    expect(getClockDisplayForIndex(tueLevels, 0).dayLabel).toBe("周二");

    const trinkets = trinketsJson as unknown as TrinketConfig[];
    const allOwned = trinkets.map((t) => ({ id: t.id, xRatio: 0.5, yRatio: 0.6 }));
    const fullSave = { ...base, placedTrinkets: allOwned };
    const endDay = applyLevelVictoryToSave(
      fullSave,
      { ...obsCfg, clock: "17:00" },
      levels,
      trinkets,
      null,
      6,
    );
    expect(endDay.nextSave.pendingTrinketChoices).toEqual([]);
    const dupClaim = claimTrinketChoice(fullSave, "coffee_cup", trinkets);
    expect(dupClaim.placedTrinkets.length).toBe(12);
  });
});
