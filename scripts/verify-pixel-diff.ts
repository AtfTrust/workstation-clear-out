import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GlobalFonts, Image, createCanvas } from "@napi-rs/canvas";
import { COZY_TOKENS } from "../src/configs/theme-tokens";
import type {
  AsciiLevelConfig,
  CopyCatalog,
  CozyAtlasManifest,
  DeskItem,
  DeskState,
  FacilitiesCatalog,
  FontMetricsTable,
  LayoutRect,
} from "../src/configs/types";
import { type CozyUpgradeCardInput, computeCozyLayout } from "../src/core/cozy-layout";
import { parseAsciiLevel } from "../src/core/level-parser";
import { listFloatingItemIds } from "../src/core/rules";
import { formatCompactCurrency, getFacilityUpgradeCost } from "../src/core/teashop-meta";
import {
  type CozyArtRegistry,
  type ImageLike,
  createPreloadedArtRegistry,
} from "../src/render/assets";
import type { HitRegion } from "../src/render/jelly-components";
import { drawMatch3View } from "../src/render/match3-view-painter";
import { drawShopView } from "../src/render/shop-view-painter";
import {
  type OffscreenCanvasLike,
  setStrokeTextCanvasFactory,
} from "../src/render/stroke-text-cache";
import { drawUnlockModalView } from "../src/render/unlock-modal-painter";
import { drawUpgradeDrawerView } from "../src/render/upgrade-drawer-painter";

const LOGICAL_WIDTH = 390;
const LOGICAL_HEIGHT = 844;
const DPR = 3;
const PHYSICAL_WIDTH = LOGICAL_WIDTH * DPR;
const PHYSICAL_HEIGHT = LOGICAL_HEIGHT * DPR;

const GOLDEN_SCREENSHOT_FILES = [
  "v2_shop@3x.png",
  "v2_shop_safe@3x.png",
  "v2_upgrade@3x.png",
  "v2_match3@3x.png",
  "v2_unlock@3x.png",
] as const;

interface LogicalMaskRect {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

interface RegionThresholdSpec {
  readonly name: string;
  readonly rect: LogicalMaskRect;
  readonly maxRmse: number;
}

interface ViewAuditSpec {
  readonly viewId: "shop" | "upgrade" | "match3" | "unlock";
  readonly refFile: string;
  readonly outFile: string;
  readonly maxOverallRmse: number;
  readonly regions: readonly RegionThresholdSpec[];
  readonly excludeRects: readonly LogicalMaskRect[];
}

function readJsonFile<T>(absPath: string): T {
  return JSON.parse(fs.readFileSync(absPath, "utf8")) as T;
}

function loadNapiImage(absPath: string): Image {
  const img = new Image();
  img.src = fs.readFileSync(absPath);
  return img;
}

function decodeImageRgba(img: Image): Uint8ClampedArray {
  const canvas = createCanvas(PHYSICAL_WIDTH, PHYSICAL_HEIGHT);
  const ctx = canvas.getContext("2d");
  ctx.drawImage(img, 0, 0, PHYSICAL_WIDTH, PHYSICAL_HEIGHT);
  return ctx.getImageData(0, 0, PHYSICAL_WIDTH, PHYSICAL_HEIGHT).data;
}

function verifyGoldenReferenceScreenshots(screenshotsDir: string): void {
  for (const fileName of GOLDEN_SCREENSHOT_FILES) {
    const absPath = path.join(screenshotsDir, fileName);
    if (!fs.existsSync(absPath)) {
      throw new Error(`[verify:pixel-diff] Missing read-only golden reference: ${absPath}`);
    }
    const img = loadNapiImage(absPath);
    if (img.width !== PHYSICAL_WIDTH || img.height !== PHYSICAL_HEIGHT) {
      throw new Error(
        `[verify:pixel-diff] Reference ${fileName} expected ${PHYSICAL_WIDTH}x${PHYSICAL_HEIGHT}, got ${img.width}x${img.height}`,
      );
    }
  }
}

function loadStage18Benchmark(rootDir: string): {
  readonly stage18: AsciiLevelConfig;
  readonly desk: DeskState;
  readonly lockedSet: ReadonlySet<string>;
} {
  const ch2Levels = readJsonFile<readonly AsciiLevelConfig[]>(
    path.join(rootDir, "assets/levels/ch2.json"),
  );
  const stage18 = ch2Levels.find((lvl) => lvl.id === "stage-018" || lvl.stageNumber === 18);
  if (!stage18) {
    throw new Error("[verify:pixel-diff] Missing stage-018 in assets/levels/ch2.json");
  }

  const desk = parseAsciiLevel(stage18, 0);
  if (desk.items.length !== COZY_TOKENS.prototypeBenchmark.match3TotalTiles) {
    throw new Error(`[verify:pixel-diff] Expected 72 tiles in stage-018, got ${desk.items.length}`);
  }

  const floatingSet = new Set(listFloatingItemIds(desk));
  const locked = new Set<string>();
  for (const item of desk.items) {
    if (!floatingSet.has(item.id)) {
      locked.add(item.id);
    }
  }
  return { stage18, desk, lockedSet: locked };
}

function buildPreviewUpgradeCards(
  catalog: FacilitiesCatalog,
  copy: CopyCatalog,
): readonly CozyUpgradeCardInput[] {
  return catalog.facilities.slice(0, 3).map((fac) => {
    const progress = fac.defaultPreviewState;
    const cost = getFacilityUpgradeCost(fac, progress);
    return {
      id: fac.id,
      name: fac.name,
      levelLabel: `Lv.${progress.level}`,
      segmentsLit: progress.segmentsLit,
      actionLabel: copy.upgradeAction,
      priceLabel: formatCompactCurrency(cost),
    };
  });
}

function buildTileStickerInteriorMasks(items: readonly DeskItem[]): readonly LogicalMaskRect[] {
  return items.map((item) => ({
    x: item.x + 5,
    y: item.y + 4,
    w: 38,
    h: 38,
  }));
}

function isPointExcluded(lx: number, ly: number, masks: readonly LogicalMaskRect[]): boolean {
  for (const m of masks) {
    if (lx >= m.x && lx <= m.x + m.w && ly >= m.y && ly <= m.y + m.h) {
      return true;
    }
  }
  return false;
}

function pixelNormalizedSqError(
  refData: Uint8ClampedArray,
  genData: Uint8ClampedArray,
  idx: number,
): number {
  const dr = (refData[idx] ?? 0) - (genData[idx] ?? 0);
  const dg = (refData[idx + 1] ?? 0) - (genData[idx + 1] ?? 0);
  const db = (refData[idx + 2] ?? 0) - (genData[idx + 2] ?? 0);
  return (dr * dr + dg * dg + db * db) / (3 * 255 * 255);
}

function computeNormalizedRmse(
  refData: Uint8ClampedArray,
  genData: Uint8ClampedArray,
  region: LogicalMaskRect,
  excludeRects: readonly LogicalMaskRect[],
): number {
  const px0 = Math.max(0, Math.floor(region.x * DPR));
  const py0 = Math.max(0, Math.floor(region.y * DPR));
  const px1 = Math.min(PHYSICAL_WIDTH, Math.ceil((region.x + region.w) * DPR));
  const py1 = Math.min(PHYSICAL_HEIGHT, Math.ceil((region.y + region.h) * DPR));
  const hasMasks = excludeRects.length > 0;

  let sqSum = 0;
  let sampleCount = 0;

  for (let py = py0; py < py1; py++) {
    const ly = py / DPR;
    for (let px = px0; px < px1; px++) {
      if (!hasMasks || !isPointExcluded(px / DPR, ly, excludeRects)) {
        sqSum += pixelNormalizedSqError(refData, genData, (py * PHYSICAL_WIDTH + px) * 4);
        sampleCount += 1;
      }
    }
  }
  return Math.sqrt(sqSum / Math.max(1, sampleCount));
}

function render3xFrame(
  outPath: string,
  paintFn: (ctx: CanvasRenderingContext2D, hits: HitRegion[]) => void,
): Uint8ClampedArray {
  const canvas = createCanvas(PHYSICAL_WIDTH, PHYSICAL_HEIGHT);
  const ctx = canvas.getContext("2d");
  ctx.save();
  ctx.scale(DPR, DPR);
  const hits: HitRegion[] = [];
  paintFn(ctx as unknown as CanvasRenderingContext2D, hits);
  ctx.restore();

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, canvas.toBuffer("image/png"));
  return ctx.getImageData(0, 0, PHYSICAL_WIDTH, PHYSICAL_HEIGHT).data;
}

function buildViewAuditSpecs(
  tileStickerMasks: readonly LogicalMaskRect[],
): readonly ViewAuditSpec[] {
  return [
    {
      viewId: "shop",
      refFile: "v2_shop@3x.png",
      outFile: "final_shop_3x.png",
      maxOverallRmse: 0.085,
      excludeRects: [],
      regions: [
        { name: "hudAndCapsule", rect: { x: 0, y: 24, w: 390, h: 80 }, maxRmse: 0.105 },
        { name: "isometricShopScene", rect: { x: 64, y: 120, w: 326, h: 610 }, maxRmse: 0.085 },
        { name: "dockAndPlayCta", rect: { x: 0, y: 700, w: 390, h: 144 }, maxRmse: 0.085 },
      ],
    },
    {
      viewId: "upgrade",
      refFile: "v2_upgrade@3x.png",
      outFile: "final_upgrade_3x.png",
      maxOverallRmse: 0.095,
      excludeRects: [],
      regions: [
        { name: "topSceneAndHud", rect: { x: 0, y: 0, w: 390, h: 315 }, maxRmse: 0.088 },
        { name: "tabsAndCloseRow", rect: { x: 0, y: 315, w: 390, h: 72 }, maxRmse: 0.082 },
        { name: "drawerCardsPanel", rect: { x: 10, y: 387, w: 370, h: 450 }, maxRmse: 0.105 },
      ],
    },
    {
      viewId: "match3",
      refFile: "v2_match3@3x.png",
      outFile: "final_match3_3x.png",
      maxOverallRmse: 0.048,
      excludeRects: tileStickerMasks,
      regions: [
        { name: "topBarAndCapsule", rect: { x: 0, y: 0, w: 390, h: 112 }, maxRmse: 0.045 },
        { name: "leftWoodAndStitch", rect: { x: 0, y: 112, w: 28, h: 520 }, maxRmse: 0.035 },
        { name: "trayAndPeekDuck", rect: { x: 0, y: 585, w: 390, h: 130 }, maxRmse: 0.035 },
        { name: "bottomJellyTools", rect: { x: 0, y: 718, w: 390, h: 126 }, maxRmse: 0.065 },
      ],
    },
    {
      viewId: "unlock",
      refFile: "v2_unlock@3x.png",
      outFile: "final_unlock_3x.png",
      maxOverallRmse: 0.055,
      excludeRects: [],
      regions: [
        { name: "tripleStrokeTitle", rect: { x: 40, y: 136, w: 310, h: 90 }, maxRmse: 0.055 },
        { name: "raysAndHeroMilktea", rect: { x: 20, y: 230, w: 350, h: 262 }, maxRmse: 0.07 },
        { name: "ribbonNameplate", rect: { x: 70, y: 490, w: 250, h: 66 }, maxRmse: 0.06 },
        { name: "cheerDuckAndConfirm", rect: { x: 0, y: 575, w: 390, h: 269 }, maxRmse: 0.048 },
      ],
    },
  ];
}

function auditSingleView(
  spec: ViewAuditSpec,
  screenshotsDir: string,
  genData: Uint8ClampedArray,
  failures: string[],
): void {
  const refImg = loadNapiImage(path.join(screenshotsDir, spec.refFile));
  const refData = decodeImageRgba(refImg);
  const fullRect: LogicalMaskRect = { x: 0, y: 0, w: LOGICAL_WIDTH, h: LOGICAL_HEIGHT };
  const overall = computeNormalizedRmse(refData, genData, fullRect, spec.excludeRects);

  const regionLogs: string[] = [];
  for (const reg of spec.regions) {
    const rmse = computeNormalizedRmse(refData, genData, reg.rect, spec.excludeRects);
    regionLogs.push(`${reg.name}=${(rmse * 100).toFixed(2)}%`);
    if (rmse > reg.maxRmse) {
      failures.push(
        `${spec.viewId}.${reg.name} RMSE ${(rmse * 100).toFixed(2)}% exceeded ${(reg.maxRmse * 100).toFixed(2)}%`,
      );
    }
  }

  if (overall > spec.maxOverallRmse) {
    failures.push(
      `${spec.viewId} overall RMSE ${(overall * 100).toFixed(2)}% exceeded ${(spec.maxOverallRmse * 100).toFixed(2)}%`,
    );
  }

  process.stdout.write(
    `[verify:pixel-diff] ${spec.viewId.padEnd(7)} overall=${(overall * 100).toFixed(2)}% (limit ${(spec.maxOverallRmse * 100).toFixed(1)}%) | ${regionLogs.join(", ")}\n`,
  );
}

function createArtAndRenderAll(
  rootDir: string,
  outDir: string,
): {
  readonly frames: Readonly<Record<ViewAuditSpec["viewId"], Uint8ClampedArray>>;
  readonly tileMasks: readonly LogicalMaskRect[];
} {
  GlobalFonts.registerFromPath(path.join(rootDir, "assets/fonts/wco-rounded.ttf"), "WcoRounded");
  const offscreenFactory = (w: number, h: number): OffscreenCanvasLike =>
    createCanvas(w, h) as unknown as OffscreenCanvasLike;
  setStrokeTextCanvasFactory(offscreenFactory);

  const manifest = readJsonFile<CozyAtlasManifest>(
    path.join(rootDir, "assets/configs/cozy-atlas.json"),
  );
  const fontMetrics = readJsonFile<FontMetricsTable>(
    path.join(rootDir, "assets/configs/font-metrics.json"),
  );
  const catalog = readJsonFile<FacilitiesCatalog>(
    path.join(rootDir, "assets/configs/facilities.json"),
  );
  const copy = readJsonFile<CopyCatalog>(path.join(rootDir, "assets/copy/zh-CN.json"));
  const { stage18, desk, lockedSet } = loadStage18Benchmark(rootDir);

  const art: CozyArtRegistry = createPreloadedArtRegistry({
    shopBg2x: loadNapiImage(
      path.join(rootDir, "assets/images/bg_office_shop_2x.jpg"),
    ) as unknown as ImageLike,
    tilesAtlas: loadNapiImage(
      path.join(rootDir, "assets/images/cozy_tiles_atlas.png"),
    ) as unknown as ImageLike,
    uiAtlas: loadNapiImage(
      path.join(rootDir, "assets/images/cozy_ui_atlas.png"),
    ) as unknown as ImageLike,
    manifest,
  });

  const defCap = COZY_TOKENS.layout390x844.defaultCapsule;
  const capsuleRect: LayoutRect = {
    left: defCap.left,
    top: defCap.top,
    width: defCap.width,
    height: defCap.height,
    right: defCap.left + defCap.width,
    bottom: defCap.top + defCap.height,
  };

  const layout = computeCozyLayout(
    { width: LOGICAL_WIDTH, height: LOGICAL_HEIGHT },
    capsuleRect,
    {
      shopLevel: COZY_TOKENS.prototypeBenchmark.shopLevel,
      coinsLabel: formatCompactCurrency(COZY_TOKENS.prototypeBenchmark.coins),
      sugarGemsLabel: String(COZY_TOKENS.prototypeBenchmark.sugarGems),
      upgradeCards: buildPreviewUpgradeCards(catalog, copy),
      stageNumber: stage18.stageNumber,
      boardTiles: desk.items
        .filter((it) => it.zone === "board")
        .map((it) => ({ id: it.id, x: it.x, y: it.y })),
      leftStackCount: stage18.sideStackCount ?? 5,
      rightStackCount: stage18.sideStackCount ?? 5,
      holdCount: 0,
      unlockTitle: copy.unlockTitle,
      unlockItemLabel: COZY_TOKENS.prototypeBenchmark.unlockItemLabel,
      unlockConfirmLabel: copy.unlockAccept,
    },
    fontMetrics,
  );

  const shop = render3xFrame(path.join(outDir, "final_shop_3x.png"), (ctx, hits) => {
    drawShopView(ctx, art, layout, hits, {
      activeView: "shop",
      reducedMotion: true,
      renderMockCapsule: true,
      fontMetrics,
    });
  });

  const upgrade = render3xFrame(path.join(outDir, "final_upgrade_3x.png"), (ctx, hits) => {
    drawUpgradeDrawerView(ctx, art, layout, hits, {
      activeTab: "upgrade",
      reducedMotion: true,
      renderMockCapsule: true,
      fontMetrics,
    });
  });

  const match3 = render3xFrame(path.join(outDir, "final_match3_3x.png"), (ctx, hits) => {
    drawMatch3View(
      ctx,
      art,
      layout,
      {
        desk,
        tray: [],
        lockedItemIds: lockedSet,
        reducedMotion: true,
        renderMockCapsule: true,
        fontMetrics,
      },
      hits,
    );
  });

  const unlock = render3xFrame(path.join(outDir, "final_unlock_3x.png"), (ctx, hits) => {
    drawUnlockModalView(ctx, art, layout, hits, {
      itemId: COZY_TOKENS.prototypeBenchmark.unlockItemId,
      reducedMotion: true,
      renderMockCapsule: true,
      offscreenFactory,
      fontMetrics,
    });
  });

  return {
    frames: { shop, upgrade, match3, unlock },
    tileMasks: buildTileStickerInteriorMasks(desk.items),
  };
}

function main(): void {
  const scriptDir = path.dirname(fileURLToPath(import.meta.url));
  const rootDir = path.resolve(scriptDir, "..");
  const screenshotsDir = path.join(
    rootDir,
    "example/cloud-duck-teashop/design-preview/screenshots",
  );
  const envOut = process.env.COZY_PIXEL_DIFF_OUT_DIR;
  const outDir =
    envOut && envOut.trim().length > 0
      ? path.resolve(envOut)
      : path.join(os.tmpdir(), "cloud-duck-teashop-pixel-diff");

  if (outDir.startsWith(path.join(rootDir, "example"))) {
    throw new Error("[verify:pixel-diff] Refusing to write into read-only example/ directory");
  }

  verifyGoldenReferenceScreenshots(screenshotsDir);
  const { frames, tileMasks } = createArtAndRenderAll(rootDir, outDir);
  const specs = buildViewAuditSpecs(tileMasks);
  const failures: string[] = [];

  for (const spec of specs) {
    auditSingleView(spec, screenshotsDir, frames[spec.viewId], failures);
  }

  if (failures.length > 0) {
    process.stderr.write(`[verify:pixel-diff] FAILED (${failures.length} threshold violations):\n`);
    for (const msg of failures) {
      process.stderr.write(`  - ${msg}\n`);
    }
    process.exit(1);
  }

  process.stdout.write(
    `[verify:pixel-diff] PASS — 5 golden 1170x2532 references intact & all 4 @3x production views within RMSE budget (frames -> ${outDir}).\n`,
  );
}

main();
