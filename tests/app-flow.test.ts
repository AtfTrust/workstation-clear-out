import { describe, expect, it } from "vitest";
import trinketsJson from "../assets/configs/trinkets.json";
import copyJson from "../assets/copy/zh-CN.json";
import ch1LevelsJson from "../assets/levels/ch1.json";
import { GameApp } from "../src/app/game-app";
import type { AsciiLevelConfig, CopyCatalog, TrinketConfig } from "../src/configs/types";
import { SAVE_SLOT_A_KEY, createDefaultSaveV2, wrapSaveEnvelope } from "../src/core/save";
import { MockPlatformAdapter } from "../src/infra/mock/mock-platform-adapter";
import { type ArtRegistry, type ImageLike, loadArtRegistry } from "../src/render/assets";
import type { HitRegion } from "../src/render/layout";

function createStubCanvasCtx(): CanvasRenderingContext2D {
  const grad = { addColorStop: () => {} };
  const target: Record<string, unknown> = {
    font: "",
    fillStyle: "",
    strokeStyle: "",
    lineWidth: 1,
    globalAlpha: 1,
    textAlign: "center",
    textBaseline: "middle",
    lineJoin: "round",
    lineCap: "round",
    miterLimit: 2,
    save: () => {},
    restore: () => {},
    translate: () => {},
    rotate: () => {},
    scale: () => {},
    setTransform: () => {},
    beginPath: () => {},
    closePath: () => {},
    moveTo: () => {},
    lineTo: () => {},
    arc: () => {},
    arcTo: () => {},
    ellipse: () => {},
    quadraticCurveTo: () => {},
    fill: () => {},
    stroke: () => {},
    fillRect: () => {},
    fillText: () => {},
    strokeText: () => {},
    drawImage: () => {},
    createLinearGradient: () => grad,
    createRadialGradient: () => grad,
    measureText: (t: string) => ({ width: t.length * 12 }),
  };
  return target as unknown as CanvasRenderingContext2D;
}

function createStubArt(): ArtRegistry {
  return loadArtRegistry(
    (): ImageLike => ({ src: "", width: 960, height: 640, onload: null, onerror: null }),
    "images",
  );
}

function getRegions(
  app: GameApp,
  ctx: CanvasRenderingContext2D,
  nowMs: number,
): readonly HitRegion[] {
  app.render(ctx, nowMs);
  return (app as unknown as { readonly hitRegions: readonly HitRegion[] }).hitRegions;
}

function mustFindRegion(
  app: GameApp,
  ctx: CanvasRenderingContext2D,
  id: string,
  nowMs: number,
): HitRegion {
  const found = getRegions(app, ctx, nowMs).find((r) => r.id === id);
  if (!found) throw new Error(`Missing region ${id}`);
  return found;
}

function tapById(app: GameApp, ctx: CanvasRenderingContext2D, id: string, nowMs: number): void {
  const r = mustFindRegion(app, ctx, id, nowMs);
  const cx = r.x + r.w / 2;
  const cy = r.y + r.h / 2;
  app.handlePointerDown(cx, cy, nowMs);
  app.handlePointerUp(cx, cy, nowMs + 20);
}

const TRAP_LEVEL: AsciiLevelConfig = {
  id: "stage-005",
  index: 4,
  chapter: 1,
  stageNumber: 5,
  title: "满盒陷阱",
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

describe("v3.0 App UI Flow, P0 Freeze Elimination & Prop Inventory Enforcement", () => {
  const copy = copyJson as unknown as CopyCatalog;
  const trinkets = trinketsJson as unknown as TrinketConfig[];

  it("P0-1 & P0-5: BOX_FULL -> PAUSE -> CHEATSHEET -> close -> resume restores BOX_FULL cleanly without freezing and locks props", () => {
    const save = { ...createDefaultSaveV2(), tutorialCompleted: true, unlockedLevelIndex: 5 };
    const platform = new MockPlatformAdapter({
      initialStorage: { [SAVE_SLOT_A_KEY]: wrapSaveEnvelope(save, 1) },
    });
    const app = new GameApp({
      platform,
      art: createStubArt(),
      levels: [TRAP_LEVEL],
      trinkets,
      copy,
    });
    const ctx = createStubCanvasCtx();

    app.startCampaignLevel(0, 1000);
    const sevenDistinct = [
      "TILE_item_0_0_0",
      "TILE_item_0_2_0",
      "TILE_item_0_4_0",
      "TILE_item_0_6_0",
      "TILE_item_0_0_2",
      "TILE_item_0_2_2",
      "TILE_item_0_4_2",
    ];
    sevenDistinct.forEach((id, idx) => tapById(app, ctx, id, 1100 + idx * 40));

    expect(app.getOverlay()).toBe("BOX_FULL");

    const boxFullRegions = getRegions(app, ctx, 2000);
    expect(boxFullRegions.some((r) => r.id === "ACTION_HINT")).toBe(false);
    expect(boxFullRegions.some((r) => r.id.startsWith("ACTION_PROP_"))).toBe(false);
    expect(boxFullRegions.some((r) => r.id === "PAUSE_GO_HOME")).toBe(true);

    tapById(app, ctx, "OPEN_PAUSE", 2100);
    expect(app.getOverlayStack()).toEqual(["BOX_FULL", "PAUSE"]);

    tapById(app, ctx, "OPEN_CHEATSHEET", 2200);
    expect(app.getOverlayStack()).toEqual(["BOX_FULL", "PAUSE", "CHEATSHEET"]);

    tapById(app, ctx, "CHEAT_CLOSE", 2300);
    expect(app.getOverlay()).toBe("PAUSE");

    tapById(app, ctx, "PAUSE_RESUME", 2400);
    expect(app.getOverlay()).toBe("BOX_FULL");

    tapById(app, ctx, "PAUSE_GO_HOME", 2500);
    expect(app.getScene()).toBe("HOME");
    expect(app.getOverlay()).toBe("NONE");
  });

  it("P0-2, P0-3 & P0-6: Home dock has zero overlap, Stage Clear saves 3 stars & advances N -> N+1, and workstation upgrades work", () => {
    const easy1: AsciiLevelConfig = {
      id: "stage-001",
      index: 0,
      chapter: 1,
      stageNumber: 1,
      title: "第一桌",
      adProtected: true,
      parTimeSec: 120,
      cols: 3,
      rows: 3,
      layers: [["A A A", ". . .", ". . ."]],
      legend: { A: "coffee_cup" },
      difficultyBand: { minBotWinRate: 0.9, maxBotWinRate: 1 },
    };
    const easy2: AsciiLevelConfig = {
      ...easy1,
      id: "stage-002",
      index: 1,
      stageNumber: 2,
      title: "第二桌",
      adProtected: false,
      layers: [["A A A", "B B B", ". . ."]],
      legend: { A: "coffee_cup", B: "red_stamp" },
    };

    const save = {
      ...createDefaultSaveV2(),
      tutorialCompleted: true,
      unlockedLevelIndex: 1,
      coins: 600,
      inventory: { undo: 0, shuffle: 0, magnet: 0, expand: 0 },
    };
    const platform = new MockPlatformAdapter({
      initialStorage: { [SAVE_SLOT_A_KEY]: wrapSaveEnvelope(save, 1) },
    });
    const app = new GameApp({
      platform,
      art: createStubArt(),
      levels: [easy1, easy2],
      trinkets,
      copy,
    });
    const ctx = createStubCanvasCtx();

    const startBtn = mustFindRegion(app, ctx, "START_CAMPAIGN", 1000);
    const prevBtn = mustFindRegion(app, ctx, "HOME_PREV_STAGE", 1000);
    expect(prevBtn.y + prevBtn.h).toBeLessThanOrEqual(startBtn.y);

    tapById(app, ctx, "HOME_UPGRADE_DESK", 1100);
    expect(app.getSave().workstationTier).toBe(2);
    expect(app.getSave().coins).toBe(150);

    app.startCampaignLevel(0, 1200);
    for (const id of ["TILE_item_0_0_0", "TILE_item_0_2_0", "TILE_item_0_4_0"]) {
      tapById(app, ctx, id, 1300);
    }
    expect(app.getOverlay()).toBe("STAGE_CLEAR");
    expect(app.getSave().bestStarsByLevel["stage-001"]).toBe(3);

    tapById(app, ctx, "NEXT_STAGE_NOW", 1400);
    expect(app.getScene()).toBe("PLAY");
    expect(app.getOverlay()).toBe("NONE");
    expect(app.getSession().config.stageNumber).toBe(2);
  });

  it("enforces strict zero-stock prop lock when coins insufficient, and two-step coin purchase when affordable", () => {
    const ch1 = ch1LevelsJson as unknown as AsciiLevelConfig[];
    const poorSave = {
      ...createDefaultSaveV2(),
      tutorialCompleted: true,
      unlockedLevelIndex: 4,
      coins: 50,
      inventory: { undo: 0, shuffle: 0, magnet: 0, expand: 0 },
    };
    const poorPlatform = new MockPlatformAdapter({
      initialStorage: { [SAVE_SLOT_A_KEY]: wrapSaveEnvelope(poorSave, 1) },
    });
    const poorApp = new GameApp({
      platform: poorPlatform,
      art: createStubArt(),
      levels: ch1,
      trinkets,
      copy,
    });
    const ctx = createStubCanvasCtx();
    poorApp.startCampaignLevel(3, 1000);
    const beforeCount = poorApp.getSession().desk.items.length;

    tapById(poorApp, ctx, "ACTION_PROP_magnet", 1100);
    expect(poorApp.getSession().desk.items.length).toBe(beforeCount);
    expect(poorPlatform.getVibrateTriggeredCount()).toBeGreaterThan(0);

    const richSave = { ...poorSave, coins: 500 };
    const richPlatform = new MockPlatformAdapter({
      initialStorage: { [SAVE_SLOT_A_KEY]: wrapSaveEnvelope(richSave, 1) },
    });
    const richApp = new GameApp({
      platform: richPlatform,
      art: createStubArt(),
      levels: ch1,
      trinkets,
      copy,
    });
    richApp.startCampaignLevel(3, 2000);
    tapById(richApp, ctx, "ACTION_PROP_magnet", 2100);
    expect(richApp.getSave().coins).toBe(500);

    tapById(richApp, ctx, "CONFIRM_BUY_PROP_magnet", 2200);
    expect(richApp.getSave().coins).toBe(500 - 260);
    expect(richApp.getSession().clearedTriplets).toBe(1);
  });
});
