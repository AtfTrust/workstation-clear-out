import { describe, expect, it } from "vitest";
import cozyAtlasJson from "../assets/configs/cozy-atlas.json";
import facilitiesJson from "../assets/configs/facilities.json";
import fontMetricsJson from "../assets/configs/font-metrics.json";
import copyJson from "../assets/copy/zh-CN.json";
import ch1LevelsJson from "../assets/levels/ch1.json";
import { GameApp } from "../src/app/game-app";
import type {
  AsciiLevelConfig,
  CopyCatalog,
  CozyAtlasManifest,
  FacilitiesCatalog,
  FontMetricsTable,
} from "../src/configs/types";
import { MockPlatformAdapter } from "../src/infra/mock/mock-platform-adapter";
import {
  type CozyArtRegistry,
  type ImageLike,
  createPreloadedArtRegistry,
} from "../src/render/assets";
import type { HitRegion } from "../src/render/jelly-components";
import {
  type OffscreenCanvasLike,
  drawCozyStrokeText,
  getStrokeTextCacheSize,
  setStrokeTextCanvasFactory,
} from "../src/render/stroke-text-cache";
import { getRuntimeFontGeneration, setRuntimeFontFamily } from "../src/render/typography";

const MANIFEST = cozyAtlasJson as unknown as CozyAtlasManifest;
const CATALOG = facilitiesJson as unknown as FacilitiesCatalog;
const FONT_METRICS = fontMetricsJson as unknown as FontMetricsTable;
const COPY = copyJson as unknown as CopyCatalog;
const CH1_LEVELS = ch1LevelsJson as unknown as AsciiLevelConfig[];

function createStubCanvasCtx(): CanvasRenderingContext2D {
  const grad = { addColorStop: () => {} };
  const transformMatrix = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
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
    shadowColor: "rgba(90, 58, 40, 0)",
    shadowBlur: 0,
    shadowOffsetX: 0,
    shadowOffsetY: 0,
    save: () => {},
    restore: () => {},
    translate: () => {},
    rotate: () => {},
    scale: () => {},
    transform: () => {},
    setTransform: () => {},
    getTransform: () => transformMatrix,
    beginPath: () => {},
    closePath: () => {},
    moveTo: () => {},
    lineTo: () => {},
    rect: () => {},
    clip: () => {},
    arc: () => {},
    arcTo: () => {},
    ellipse: () => {},
    quadraticCurveTo: () => {},
    bezierCurveTo: () => {},
    setLineDash: () => {},
    fill: () => {},
    stroke: () => {},
    fillRect: () => {},
    clearRect: () => {},
    fillText: () => {},
    strokeText: () => {},
    drawImage: () => {},
    createLinearGradient: () => grad,
    createRadialGradient: () => grad,
    measureText: (t: string) => ({ width: t.length * 14 }),
  };
  return target as unknown as CanvasRenderingContext2D;
}

function createFakeImage(width: number, height: number): ImageLike {
  return {
    src: "stub",
    width,
    height,
    naturalWidth: width,
    naturalHeight: height,
    complete: true,
    onload: null,
    onerror: null,
  };
}

function createStubArt(): CozyArtRegistry {
  return createPreloadedArtRegistry({
    shopBg2x: createFakeImage(1512, 2688),
    tilesAtlas: createFakeImage(MANIFEST.sheets.tiles.width, MANIFEST.sheets.tiles.height),
    uiAtlas: createFakeImage(MANIFEST.sheets.ui.width, MANIFEST.sheets.ui.height),
    manifest: MANIFEST,
  });
}

function mustFindRegion(
  app: GameApp,
  ctx: CanvasRenderingContext2D,
  id: string,
  nowMs: number,
): HitRegion {
  app.render(ctx, nowMs);
  const found = app.getHitRegions().find((r) => r.id === id);
  if (!found) {
    const available = app
      .getHitRegions()
      .map((r) => r.id)
      .join(", ");
    throw new Error(`Missing hit region "${id}" (available: ${available})`);
  }
  return found;
}

function tapRegion(app: GameApp, ctx: CanvasRenderingContext2D, id: string, nowMs: number): void {
  const r = mustFindRegion(app, ctx, id, nowMs);
  const cx = r.x + r.w / 2;
  const cy = r.y + r.h / 2;
  app.handlePointerDown(cx, cy, nowMs);
  app.handlePointerUp(cx, cy, nowMs + 16);
}

const RAPID_EIGHT_LEVEL: AsciiLevelConfig = {
  id: "stage-004",
  index: 3,
  chapter: 1,
  stageNumber: 4,
  title: "蜜桃气泡饮",
  adProtected: false,
  cols: 6,
  rows: 4,
  layers: [["A B C D E F", "G H A B C D", "E F G H A B", "C D E F G H"]],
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
  difficultyBand: { minBotWinRate: 0.4, maxBotWinRate: 0.9 },
};

const QUICK_WIN_LEVEL: AsciiLevelConfig = {
  id: "stage-001",
  index: 0,
  chapter: 1,
  stageNumber: 1,
  title: "云朵初开张",
  adProtected: false,
  cols: 3,
  rows: 2,
  layers: [["A A A", "B B B"]],
  legend: {
    A: "cloud_milktea",
    B: "warm_bento",
  },
  difficultyBand: { minBotWinRate: 0.8, maxBotWinRate: 1 },
};

describe("GameApp 4-view routing, OverlayStack deadlock freedom & two-phase Match-3 E2E", () => {
  it("upgrades 5 facility segments in UPGRADE_DRAWER -> pushes UNLOCK_MODAL -> pops cleanly without deadlock", () => {
    const platform = new MockPlatformAdapter();
    const s0 = platform.loadSave();
    platform.writeSave({ ...s0, coins: 8000, sugarGems: 50 });

    const ctx = createStubCanvasCtx();
    const app = new GameApp({
      platform,
      art: createStubArt(),
      levels: CH1_LEVELS,
      catalog: CATALOG,
      copy: COPY,
      fontMetrics: FONT_METRICS,
      manifest: MANIFEST,
      todayIsoProvider: () => "2026-12-10",
    });

    expect(app.getScene()).toBe("SHOP");
    expect(app.getTopOverlay()).toBeNull();

    tapRegion(app, ctx, "SHOP_DOCK_UPGRADE", 1000);
    expect(app.getOverlayStack()).toEqual(["UPGRADE_DRAWER"]);

    app.handleWheel(90);
    app.handleWheel(-90);
    tapRegion(app, ctx, "UPGRADE_FILTER_drink", 1100);
    tapRegion(app, ctx, "UPGRADE_FILTER_all", 1200);

    for (let seg = 1; seg <= 4; seg++) {
      tapRegion(app, ctx, "UPGRADE_CARD_BTN_teabar", 1300 + seg * 100);
      expect(app.getSave().facilities.teabar.segmentsLit).toBe(seg);
      expect(app.getTopOverlay()).toBe("UPGRADE_DRAWER");
    }

    tapRegion(app, ctx, "UPGRADE_CARD_BTN_teabar", 1800);
    expect(app.getSave().facilities.teabar.level).toBe(2);
    expect(app.getSave().facilities.teabar.segmentsLit).toBe(0);
    expect(app.getSave().unlockedItems).toContain("pearl_latte");
    expect(app.getSave().sugarGems).toBe(70);
    expect(app.getOverlayStack()).toEqual(["UPGRADE_DRAWER", "UNLOCK_MODAL"]);
    expect(app.getTopOverlay()).toBe("UNLOCK_MODAL");
    expect(platform.getPlayedCues()).toContain("unlock_fanfare");

    tapRegion(app, ctx, "UNLOCK_CONFIRM", 2000);
    expect(app.getOverlayStack()).toEqual(["UPGRADE_DRAWER"]);
    expect(app.getTopOverlay()).toBe("UPGRADE_DRAWER");

    tapRegion(app, ctx, "DRAWER_TAB_IDLE", 2100);
    tapRegion(app, ctx, "UPGRADE_CARD_BTN_daisy_planter", 2200);
    expect(app.getSave().decorIds).toContain("daisy_planter");
    expect(app.getSave().equippedDecorIds).toContain("daisy_planter");

    tapRegion(app, ctx, "DRAWER_CLOSE", 2300);
    expect(app.getTopOverlay()).toBeNull();
  });

  it("completes Check-In, Daily Tasks, Shelf Catalog, Pause Settings, and Stage Map launch", () => {
    const platform = new MockPlatformAdapter();
    const s0 = platform.loadSave();
    platform.writeSave({
      ...s0,
      coins: 3000,
      unlockedLevelIndex: 3,
      facilities: {
        ...s0.facilities,
        teabar: { level: 1, segmentsLit: 2 },
      },
    });

    const ctx = createStubCanvasCtx();
    const app = new GameApp({
      platform,
      art: createStubArt(),
      levels: CH1_LEVELS,
      catalog: CATALOG,
      copy: COPY,
      fontMetrics: FONT_METRICS,
      manifest: MANIFEST,
      todayIsoProvider: () => "2026-12-10",
    });

    tapRegion(app, ctx, "SHOP_ENTRY_CHECK_IN", 1000);
    expect(app.getTopOverlay()).toBe("CHECK_IN");
    const coinsBeforeCheckIn = app.getSave().coins;
    tapRegion(app, ctx, "CHECK_IN_CLAIM", 1100);
    expect(app.getSave().coins).toBe(coinsBeforeCheckIn + 180);
    expect(app.getSave().lastCheckInDate).toBe("2026-12-10");
    tapRegion(app, ctx, "MODAL_CLOSE", 1200);
    expect(app.getTopOverlay()).toBeNull();

    tapRegion(app, ctx, "SHOP_ENTRY_TASK", 1300);
    expect(app.getTopOverlay()).toBe("DAILY_TASKS");
    const coinsBeforeTask = app.getSave().coins;
    tapRegion(app, ctx, "TASK_ACTION_upgrade_2_segs", 1400);
    expect(app.getSave().coins).toBe(coinsBeforeTask + 180);
    tapRegion(app, ctx, "MODAL_CLOSE", 1500);

    tapRegion(app, ctx, "SHOP_DOCK_SHELF", 1600);
    expect(app.getTopOverlay()).toBe("SHELF_CATALOG");
    tapRegion(app, ctx, "SHELF_FILTER_dessert", 1700);
    tapRegion(app, ctx, "SHELF_FILTER_all", 1800);
    tapRegion(app, ctx, "SHELF_PAGE_NEXT", 1900);
    tapRegion(app, ctx, "MODAL_CLOSE", 2000);

    tapRegion(app, ctx, "SHOP_AVATAR", 2100);
    expect(app.getTopOverlay()).toBe("PAUSE");
    tapRegion(app, ctx, "TOGGLE_MOTION", 2200);
    expect(app.getSave().reducedMotion).toBe(true);
    tapRegion(app, ctx, "PAUSE_RESUME", 2300);
    expect(app.getTopOverlay()).toBeNull();

    tapRegion(app, ctx, "SHOP_PLAY_CTA", 2400);
    expect(app.getTopOverlay()).toBe("STAGE_MAP");
    tapRegion(app, ctx, "STAGE_SELECT_1", 2500);
    tapRegion(app, ctx, "START_SELECTED_STAGE", 2600);
    expect(app.getScene()).toBe("MATCH3");
    expect(app.getSession().config.index).toBe(1);
  });

  function collectDistinctTileIds(app: GameApp, limit: number): string[] {
    const seen = new Set<string>();
    const ids: string[] = [];
    for (const item of app.getSession().desk.items) {
      if (!seen.has(item.itemType) && ids.length < limit) {
        seen.add(item.itemType);
        ids.push(item.id);
      }
    }
    return ids;
  }

  function tapAllTiles(
    app: GameApp,
    ctx: CanvasRenderingContext2D,
    ids: readonly string[],
    startMs: number,
  ): void {
    for (let i = 0; i < ids.length; i++) {
      const id = ids[i];
      if (id) {
        tapRegion(app, ctx, `TILE_${id}`, startMs + i * 10);
      }
    }
  }

  it("locks 8th rapid in-flight tap, blocks tools with TOOL_BUSY during flight, and centers MOVE_OUT", () => {
    const platform = new MockPlatformAdapter();
    const s0 = platform.loadSave();
    platform.writeSave({
      ...s0,
      unlockedLevelIndex: 5,
      coins: 1000,
      inventory: { undo: 2, shuffle: 2, moveOut: 2, expandSlot: 1, eliminatePair: 1 },
    });

    const ctx = createStubCanvasCtx();
    const app = new GameApp({
      platform,
      art: createStubArt(),
      levels: [QUICK_WIN_LEVEL, RAPID_EIGHT_LEVEL],
      catalog: CATALOG,
      copy: COPY,
      fontMetrics: FONT_METRICS,
      manifest: MANIFEST,
      todayIsoProvider: () => "2026-12-10",
    });

    app.startCampaignStage(1);
    app.tick(1000);
    app.render(ctx, 1000);

    const eightDistinctIds = collectDistinctTileIds(app, 8);
    expect(eightDistinctIds).toHaveLength(8);
    tapAllTiles(app, ctx, eightDistinctIds, 1010);

    expect(app.getSession().tray).toHaveLength(7);
    expect(app.getSession().tray.every((s) => s.flightState === "flying")).toBe(true);

    const invBeforeBusy = { ...app.getSave().inventory };
    tapRegion(app, ctx, "TOOL_MOVE_OUT", 1120);
    tapRegion(app, ctx, "TOOL_UNDO", 1140);
    tapRegion(app, ctx, "TOOL_SHUFFLE", 1160);
    expect(app.getSave().inventory).toEqual(invBeforeBusy);
    expect(app.getSession().tray).toHaveLength(7);

    app.startCampaignStage(1);
    app.tick(2000);
    tapAllTiles(app, ctx, eightDistinctIds.slice(0, 2), 2010);
    app.tick(2450);
    expect(app.getSession().tray.every((s) => s.flightState === "landed")).toBe(true);

    tapRegion(app, ctx, "TOOL_UNDO", 2500);
    expect(app.getSave().inventory.undo).toBe(1);
    expect(app.getSession().tray).toHaveLength(1);

    tapRegion(app, ctx, "TOOL_MOVE_OUT", 2550);
    expect(app.getSave().inventory.moveOut).toBe(1);
    expect(app.getSession().tray).toHaveLength(0);
    const holdOne = app.getSession().desk.items.filter((i) => i.zone === "hold");
    expect(holdOne).toHaveLength(1);
    expect(holdOne[0]?.x).toBe(171);
    expect(holdOne[0]?.y).toBe(474);

    tapRegion(app, ctx, "TOOL_SHUFFLE", 2600);
    expect(app.getSave().inventory.shuffle).toBe(1);
  });

  it("settles two-phase triplet victory, restores SaveV4 crash sessions, and rescues BOX_FULL via ad & coins", async () => {
    const platform = new MockPlatformAdapter({ simulateAdMode: "COMPLETE" });
    const s0 = platform.loadSave();
    platform.writeSave({ ...s0, coins: 900, sugarGems: 10, unlockedLevelIndex: 5 });

    const ctx = createStubCanvasCtx();
    const app = new GameApp({
      platform,
      art: createStubArt(),
      levels: [QUICK_WIN_LEVEL, RAPID_EIGHT_LEVEL],
      catalog: CATALOG,
      copy: COPY,
      fontMetrics: FONT_METRICS,
      manifest: MANIFEST,
      todayIsoProvider: () => "2026-12-10",
    });

    app.startCampaignStage(0);
    app.tick(1000);
    const groupA = app
      .getSession()
      .desk.items.filter((i) => i.itemType === "cloud_milktea")
      .map((i) => i.id);
    const groupB = app
      .getSession()
      .desk.items.filter((i) => i.itemType === "warm_bento")
      .map((i) => i.id);

    tapAllTiles(app, ctx, groupA, 1010);

    const crashedApp = new GameApp({
      platform,
      art: createStubArt(),
      levels: [QUICK_WIN_LEVEL, RAPID_EIGHT_LEVEL],
      catalog: CATALOG,
      copy: COPY,
      fontMetrics: FONT_METRICS,
      manifest: MANIFEST,
      todayIsoProvider: () => "2026-12-10",
    });
    expect(crashedApp.getScene()).toBe("MATCH3");

    app.tick(1450);
    app.tick(1820);
    expect(app.getSession().clearedTriplets).toBe(1);

    tapAllTiles(app, ctx, groupB, 1850);
    app.tick(2280);
    app.tick(2650);

    expect(app.getSession().phase).toBe("CLEARED");
    expect(app.getTopOverlay()).toBe("STAGE_CLEAR");
    expect(app.getSave().completedLevelIds).toContain("stage-001");
    expect(app.getSave().bestStarsByLevel["stage-001"]).toBe(3);

    tapRegion(app, ctx, "NEXT_STAGE_NOW", 2700);
    expect(app.getSession().config.id).toBe("stage-004");

    const sevenDistinct = collectDistinctTileIds(app, 7);
    tapAllTiles(app, ctx, sevenDistinct, 3000);
    app.tick(3460);
    expect(app.getSession().phase).toBe("BOX_FULL");
    expect(app.getTopOverlay()).toBe("BOX_FULL");

    await app.executeAdOrFreeBoxRescue();
    expect(app.getSession().phase).toBe("PLAYING");
    expect(app.getTopOverlay()).toBeNull();
    expect(app.getSession().desk.items.filter((i) => i.zone === "hold")).toHaveLength(3);

    const holdIds = app
      .getSession()
      .desk.items.filter((i) => i.zone === "hold")
      .map((i) => i.id);
    tapAllTiles(app, ctx, holdIds, 3600);
    app.tick(4050);
    expect(app.getSession().phase).toBe("BOX_FULL");
    expect(app.getTopOverlay()).toBe("BOX_FULL");

    const coinsBeforeRescue = app.getSave().coins;
    tapRegion(app, ctx, "MODAL_COIN_RESCUE", 4100);
    expect(app.getSession().phase).toBe("PLAYING");
    expect(app.getTopOverlay()).toBeNull();
    expect(app.getSave().coins).toBe(coinsBeforeRescue - 220);
  });

  it("protects sugarGems on 0-inventory tools, resets daily tasks on Day 2, claims counter revenue, and purges font cache on load", () => {
    // 1. P0-1: Async font load invalidates Frame-1 fallback glyphBitmapCache
    const stubCtx = createStubCanvasCtx();
    setStrokeTextCanvasFactory(
      (width, height): OffscreenCanvasLike => ({
        width,
        height,
        getContext: () => stubCtx,
      }),
    );
    drawCozyStrokeText(stubCtx, 40, 20, { text: "云朵奶茶", fontSize: 18, strokeWidth: 5 });
    expect(getStrokeTextCacheSize()).toBe(1);
    const genBefore = getRuntimeFontGeneration();
    setRuntimeFontFamily("WcoRounded");
    expect(getRuntimeFontGeneration()).toBe(genBefore + 1);
    drawCozyStrokeText(stubCtx, 40, 20, { text: "云朵奶茶", fontSize: 18, strokeWidth: 5 });
    expect(getStrokeTextCacheSize()).toBe(1);
    setStrokeTextCanvasFactory(null);

    // 2. P0-3: Zero-inventory tool NEVER drains sugarGems when coins are insufficient
    let currentDay = "2026-12-10";
    const platform = new MockPlatformAdapter();
    const s0 = platform.loadSave();
    platform.writeSave({
      ...s0,
      coins: 50,
      sugarGems: 88,
      unlockedLevelIndex: 5,
      lastRevenueClaimMs: 1_000,
      inventory: { undo: 0, shuffle: 0, moveOut: 0, expandSlot: 0, eliminatePair: 0 },
    });

    const app = new GameApp({
      platform,
      art: createStubArt(),
      levels: [RAPID_EIGHT_LEVEL],
      catalog: CATALOG,
      copy: COPY,
      fontMetrics: FONT_METRICS,
      manifest: MANIFEST,
      todayIsoProvider: () => currentDay,
    });

    // P1-2: Claim accrued counter revenue in SHOP (20 minutes elapsed)
    app.render(stubCtx, 1_000 + 20 * 60_000);
    expect(app.getHitRegions().some((r) => r.id === "SHOP_CLAIM_REVENUE")).toBe(true);
    tapRegion(app, stubCtx, "SHOP_CLAIM_REVENUE", 1_000 + 20 * 60_000);
    expect(app.getSave().coins).toBeGreaterThan(50);

    // P1-1: Decor tab eliminates 42px top gap
    tapRegion(app, stubCtx, "SHOP_DOCK_DECOR", 1_300_000);
    app.render(stubCtx, 1_300_000);
    expect(app.getCozyLayout().upgrade.listRect.top).toBe(
      app.getCozyLayout().upgrade.chipsRowRect.top,
    );
    tapRegion(app, stubCtx, "DRAWER_CLOSE", 1_300_100);

    // Drain coins below 160 and test 0-inventory shuffle tool
    platform.writeSave({ ...app.getSave(), coins: 40, sugarGems: 88 });
    const lowCoinApp = new GameApp({
      platform,
      art: createStubArt(),
      levels: [QUICK_WIN_LEVEL, RAPID_EIGHT_LEVEL],
      catalog: CATALOG,
      copy: COPY,
      fontMetrics: FONT_METRICS,
      manifest: MANIFEST,
      todayIsoProvider: () => currentDay,
    });
    lowCoinApp.startCampaignStage(1);
    lowCoinApp.render(stubCtx, 2_000);
    tapRegion(lowCoinApp, stubCtx, "TOOL_SHUFFLE", 2_100);
    expect(lowCoinApp.getSave().sugarGems).toBe(88);
    expect(lowCoinApp.getSave().coins).toBe(40);

    // Clear stage 0 on Day 1, then advance to Day 2 and verify task reset
    lowCoinApp.startCampaignStage(0);
    const allSix = lowCoinApp.getSession().desk.items.map((i) => i.id);
    tapAllTiles(lowCoinApp, stubCtx, allSix.slice(0, 3), 3_000);
    lowCoinApp.tick(3_450);
    lowCoinApp.tick(3_850);
    tapAllTiles(lowCoinApp, stubCtx, allSix.slice(3, 6), 3_900);
    lowCoinApp.tick(4_350);
    lowCoinApp.tick(4_750);
    expect(lowCoinApp.getSave().dailyTaskState?.stagesCleared).toBe(1);

    tapRegion(lowCoinApp, stubCtx, "PAUSE_GO_SHOP", 4_800);
    currentDay = "2026-12-11";
    tapRegion(lowCoinApp, stubCtx, "SHOP_ENTRY_TASK", 5_000);
    const coinsDay2 = lowCoinApp.getSave().coins;
    tapRegion(lowCoinApp, stubCtx, "TASK_ACTION_clear_1_stage", 5_100);
    // Day 2 task is 0/1 ("去调制"), so tapping launches stage instead of granting free coins!
    expect(lowCoinApp.getSave().coins).toBe(coinsDay2);
    expect(lowCoinApp.getScene()).toBe("MATCH3");
  });
});
