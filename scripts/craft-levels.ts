import fs from "node:fs";
import path from "node:path";
import {
  type AsciiLevelConfig,
  CORE_ITEM_IDS,
  type ChapterId,
  type ItemId,
  type ShapeMaskId,
  type TeashopCategoryId,
} from "../src/configs/types";
import {
  type ConstructiveSpec,
  type WaveConstructiveSpec,
  buildConstructiveLevel,
} from "../src/core/constructive-builder";
import { simulateBotWinStats, solveLevel } from "../src/core/solver";

export interface DifficultyDesignEntry {
  readonly stageNumber: number;
  readonly chapter: ChapterId;
  readonly role: "onboarding" | "normal" | "spike" | "breather" | "gauntlet" | "boss";
  readonly targetWin: number;
  readonly minWin: number;
  readonly maxWin: number;
  readonly minTypes: number;
}

interface StageBuildBlueprint {
  readonly design: DifficultyDesignEntry;
  readonly id: string;
  readonly title: string;
  readonly cols: number;
  readonly rows: number;
  readonly layerCount: number;
  readonly triplets: number;
  readonly sideStackCount: number;
  readonly exactPyramid: boolean;
  readonly fixedItemPool: readonly ItemId[] | undefined;
  readonly baseTypes: number;
  readonly preferredCategories: readonly TeashopCategoryId[];
  readonly shapeMask: ShapeMaskId;
  readonly obstacles: readonly string[];
  readonly stickyCount: number;
  readonly folderCount: number;
  readonly extraWaveTriplets: readonly number[];
}

const STAGE_TITLES: readonly string[] = [
  "云朵初开张",
  "珍珠咕噜噜",
  "薄荷小清凉",
  "暖暖便当香",
  "鲜奶打绵泡",
  "清冽矿泉水",
  "星星小蛋糕",
  "咔滋脆薯片",
  "蜜桃甜方糖",
  "冰块叮咚声",
  "茶香满庭院",
  "松软厚吐司",
  "鲜柠果茶爽",
  "小鸭迎新客",
  "吧台亮晶晶",
  "首日满堂彩",
  "奶油保温盖",
  "招牌云朵茶",
  "焦糖珍珠杯",
  "气泡滋滋冒",
  "海苔包饭团",
  "黄油脆曲奇",
  "奶泡滑布丁",
  "芒果冰沙爽",
  "酥皮小泡芙",
  "热乎咖喱饭",
  "蜂蜜甜华夫",
  "窗台小雏菊",
  "海苔脆脆卷",
  "双倍厚奶盖",
  "甜品摆满柜",
  "午后茶歇会",
  "便当叠两层",
  "金黄厚蛋卷",
  "芝士融化啦",
  "冰爽鲜柠茶",
  "饭团排排摆",
  "薄荷气泡水",
  "脆卷嘎嘣脆",
  "满格热便当",
  "草莓甜奶泡",
  "华夫甜滋滋",
  "曲奇热焙香",
  "泉水冰冰凉",
  "三层食盒满",
  "果茶加满冰",
  "浓香满吧台",
  "便当大满贯",
  "小鸭打个盹",
  "蜂蜜暖灯亮",
  "轻声递奶茶",
  "布丁软乎乎",
  "甜香醒小鸭",
  "遮阳薄荷棚",
  "方糖落杯底",
  "拿铁醇奶香",
  "泡芙爆甜浆",
  "庭院小泳圈",
  "华夫格格香",
  "冰柜补满啦",
  "双杯齐出餐",
  "茶汤清亮亮",
  "晚晴暖茶铺",
  "星夜特调会",
  "晨光洒枫木",
  "六柜齐开张",
  "招牌全上架",
  "奶茶摇不停",
  "便当暖胃口",
  "双鸭齐午睡",
  "甜品叠高高",
  "零食装满箱",
  "冰饮沁心凉",
  "蜂蜜甜丝丝",
  "满店奶油香",
  "托盘稳稳端",
  "徽章闪闪亮",
  "新客笑呵呵",
  "茶铺好礼多",
  "云朵星茶会",
];

const CHAPTER_CATEGORIES: Readonly<Record<1 | 2 | 3 | 4 | 5, readonly TeashopCategoryId[]>> = {
  1: ["drink", "snack"],
  2: ["drink", "dessert"],
  3: ["bento", "drink", "snack"],
  4: ["dessert", "bento", "drink"],
  5: ["drink", "bento", "dessert", "snack"],
};

const SHAPES_CYCLE: readonly ShapeMaskId[] = [
  "standard_pyramid",
  "teacup",
  "bento_grid",
  "twin_counters",
  "courtyard",
  "duck_face",
];

function resolveStageRole(
  posInChapter: number,
  stageNumber: number,
): DifficultyDesignEntry["role"] {
  if (stageNumber <= 2) return "onboarding";
  if (posInChapter === 16) return "boss";
  if (posInChapter === 5 || posInChapter === 10) return "spike";
  if (posInChapter === 6 || posInChapter === 11) return "breather";
  if (posInChapter === 15) return "gauntlet";
  return "normal";
}

const CHAPTER_BASE_WIN: Readonly<Record<1 | 2 | 3 | 4 | 5, number>> = {
  1: 0.76,
  2: 0.57,
  3: 0.44,
  4: 0.32,
  5: 0.24,
};

const CHAPTER_SLOPE_WIN: Readonly<Record<1 | 2 | 3 | 4 | 5, number>> = {
  1: 0.11,
  2: 0.09,
  3: 0.08,
  4: 0.07,
  5: 0.06,
};

const ROLE_WIN_OFFSET: Readonly<Record<DifficultyDesignEntry["role"], number>> = {
  onboarding: 0,
  normal: 0,
  spike: -0.075,
  breather: 0.075,
  gauntlet: -0.05,
  boss: -0.11,
};

const CHAPTER_MIN_TYPES: Readonly<Record<1 | 2 | 3 | 4 | 5, number>> = {
  1: 6,
  2: 6,
  3: 7,
  4: 8,
  5: 8,
};

function computeAuthoredTargetWin(
  chapter: 1 | 2 | 3 | 4 | 5,
  posInChapter: number,
  role: DifficultyDesignEntry["role"],
  stageNumber: number,
): number {
  if (stageNumber === 1) return 0.92;
  if (stageNumber === 2) return 0.86;
  if (stageNumber === 18) return 0.78;

  const chBase = CHAPTER_BASE_WIN[chapter];
  const slope = ((posInChapter - 1) / 15) * CHAPTER_SLOPE_WIN[chapter];
  const target = chBase - slope + ROLE_WIN_OFFSET[role];
  return Math.max(0.08, Math.min(0.95, Math.round(target * 1000) / 1000));
}

function resolveMinTypes(stageNumber: number, chapter: 1 | 2 | 3 | 4 | 5): number {
  if (stageNumber <= 2 || stageNumber === 18) return 6;
  return CHAPTER_MIN_TYPES[chapter];
}

function buildDesignEntry(index: number): DifficultyDesignEntry {
  const stageNumber = index + 1;
  const chapter = (Math.floor(index / 16) + 1) as 1 | 2 | 3 | 4 | 5;
  const pos = (index % 16) + 1;
  const role = resolveStageRole(pos, stageNumber);
  const targetWin = computeAuthoredTargetWin(chapter, pos, role, stageNumber);
  const isBenchmark18 = stageNumber === 18;
  const downMargin = isBenchmark18 ? 0.2 : role === "boss" ? 0.14 : 0.095;
  const upMargin = isBenchmark18 ? 0.18 : role === "boss" ? 0.12 : 0.095;

  return {
    stageNumber,
    chapter,
    role,
    targetWin,
    minWin: Math.max(0.03, Math.round((targetWin - downMargin) * 1000) / 1000),
    maxWin: Math.min(1.0, Math.round((targetWin + upMargin) * 1000) / 1000),
    minTypes: resolveMinTypes(stageNumber, chapter),
  };
}

function resolveChapterObstacles(
  chapter: 1 | 2 | 3 | 4 | 5,
  pos: number,
  isBoss: boolean,
): readonly string[] {
  if (chapter <= 3) return [];
  if (chapter === 4) return [pos >= 8 || isBoss ? "Z3" : "Z2"];
  const primary = pos >= 8 || isBoss ? "Z4" : "Z3";
  return isBoss ? [primary, "Z2"] : [primary];
}

function resolveChapterMechanics(
  stageNumber: number,
  chapter: 1 | 2 | 3 | 4 | 5,
  pos: number,
  isBoss: boolean,
): {
  readonly obstacles: readonly string[];
  readonly stickyCount: number;
  readonly folderCount: number;
} {
  if (stageNumber === 18) {
    return { obstacles: [], stickyCount: 0, folderCount: 0 };
  }
  const bossExtra = isBoss ? 2 : 0;
  const stickyCount = chapter >= 2 ? 3 + Math.floor(pos / 4) + bossExtra : 0;
  const folderCount = chapter >= 3 ? (isBoss ? 2 : 2 + Math.floor(pos / 6)) : 0;
  return {
    obstacles: resolveChapterObstacles(chapter, pos, isBoss),
    stickyCount,
    folderCount,
  };
}

function resolveGridDimensions(
  stageNumber: number,
  ch: 1 | 2 | 3 | 4 | 5,
  pos: number,
  triplets: number,
): { readonly cols: number; readonly rows: number; readonly layerCount: number } {
  if (stageNumber === 1) return { cols: 4, rows: 4, layerCount: 2 };
  if (stageNumber === 2) return { cols: 5, rows: 4, layerCount: 3 };
  if (stageNumber === 18) return { cols: 6, rows: 5, layerCount: 3 };
  if (ch === 1 && pos <= 6) return { cols: 5, rows: 5, layerCount: 3 };
  return { cols: 6, rows: 5, layerCount: ch >= 4 || triplets >= 25 ? 5 : 4 };
}

const CHAPTER_BASE_STACKS: Readonly<Record<1 | 2 | 3 | 4 | 5, readonly [number, number, number]>> =
  {
    1: [7, 2, 3],
    2: [9, 3, 4],
    3: [99, 4, 4],
    4: [8, 4, 5],
    5: [99, 5, 5],
  };

function resolveSideStackCount(stageNumber: number, ch: 1 | 2 | 3 | 4 | 5, pos: number): number {
  if (stageNumber <= 2) return 0;
  if (stageNumber === 18) return 5;
  const [splitPos, lowCount, highCount] = CHAPTER_BASE_STACKS[ch];
  return pos >= splitPos ? highCount : lowCount;
}

function resolveRegularTriplets(ch: 1 | 2 | 3 | 4 | 5, pos: number): number {
  if (ch === 1) return 11 + Math.floor(pos * 0.6);
  if (ch === 2) return 21 + Math.floor(pos / 3);
  if (ch === 3) return 24 + Math.floor(pos / 4);
  if (ch === 4) return 27 + Math.floor(pos / 5);
  return pos === 15 ? 32 : 28 + Math.floor(pos / 4);
}

function resolveWaveTriplets(
  stageNumber: number,
  ch: 1 | 2 | 3 | 4 | 5,
  pos: number,
  isBoss: boolean,
): { readonly triplets: number; readonly extraWaveTriplets: readonly number[] } {
  if (stageNumber === 1) return { triplets: 6, extraWaveTriplets: [] };
  if (stageNumber === 2) return { triplets: 9, extraWaveTriplets: [] };
  if (stageNumber === 18) return { triplets: 24, extraWaveTriplets: [] };
  if (isBoss) return { triplets: 18, extraWaveTriplets: [18] };
  return { triplets: resolveRegularTriplets(ch, pos), extraWaveTriplets: [] };
}

function resolveBaseTypes(
  isBenchmark18: boolean,
  role: DifficultyDesignEntry["role"],
  minTypes: number,
  pos: number,
): number {
  if (isBenchmark18) return 6;
  if (role === "breather" || role === "onboarding") return minTypes;
  return Math.min(18, minTypes + 1 + Math.floor(pos / 4));
}
function resolveShapeMask(stageNumber: number, index: number, ch: number): ShapeMaskId {
  if (stageNumber <= 2 || stageNumber === 18) return "standard_pyramid";
  return SHAPES_CYCLE[(index + ch) % SHAPES_CYCLE.length] ?? "standard_pyramid";
}

function buildBlueprint(index: number): StageBuildBlueprint {
  const design = buildDesignEntry(index);
  const ch = design.chapter as 1 | 2 | 3 | 4 | 5;
  const pos = (index % 16) + 1;
  const isBoss = design.role === "boss";
  const isBenchmark18 = design.stageNumber === 18;
  const mech = resolveChapterMechanics(design.stageNumber, ch, pos, isBoss);
  const waves = resolveWaveTriplets(design.stageNumber, ch, pos, isBoss);
  const dims = resolveGridDimensions(design.stageNumber, ch, pos, waves.triplets);
  const sideStackCount = resolveSideStackCount(design.stageNumber, ch, pos);

  return {
    design,
    id: `stage-${String(design.stageNumber).padStart(3, "0")}`,
    title: STAGE_TITLES[index] ?? `第${design.stageNumber}关`,
    cols: dims.cols,
    rows: dims.rows,
    layerCount: dims.layerCount,
    triplets: waves.triplets,
    sideStackCount,
    exactPyramid: isBenchmark18,
    fixedItemPool: isBenchmark18 ? CORE_ITEM_IDS : undefined,
    baseTypes: resolveBaseTypes(isBenchmark18, design.role, design.minTypes, pos),
    preferredCategories: CHAPTER_CATEGORIES[ch],
    shapeMask: resolveShapeMask(design.stageNumber, index, ch),
    obstacles: mech.obstacles,
    stickyCount: mech.stickyCount,
    folderCount: mech.folderCount,
    extraWaveTriplets: waves.extraWaveTriplets,
  };
}

function deriveWaveKnobs(
  bp: StageBuildBlueprint,
  attempt: number,
  waveSalt: number,
): {
  readonly typeCount: number;
  readonly interleaveWidth: number;
  readonly mixRatio: number;
  readonly chainBias: number;
} {
  const a = attempt + waveSalt * 13;
  const typeShift = (a % 11) - 4;
  const rawTypeCount = Math.max(
    bp.design.minTypes,
    Math.min(18, Math.min(bp.triplets, bp.baseTypes + typeShift)),
  );
  const typeCount = bp.fixedItemPool ? bp.fixedItemPool.length : rawTypeCount;
  const isBoss = bp.design.role === "boss";
  const effectiveTarget = isBoss
    ? bp.design.targetWin ** (1 / (1 + bp.extraWaveTriplets.length))
    : bp.design.targetWin;
  const targetHardness = Math.max(0, 1 - effectiveTarget);
  const centerWidth = 1 + Math.round(targetHardness * 4);
  const widthShift = (Math.floor(a / 11) % 5) - 2;
  const interleaveWidth = Math.max(1, Math.min(5, centerWidth + widthShift));
  const mixRatio = Math.max(0.08, Math.min(1.0, 0.12 + ((a * 37) % 11) * 0.085));
  const chainBias = Math.max(
    0.12,
    Math.min(0.98, 0.25 + targetHardness * 0.58 + ((a % 5) - 2) * 0.08),
  );
  return { typeCount, interleaveWidth, mixRatio, chainBias };
}

function buildExtraWavesForAttempt(
  bp: StageBuildBlueprint,
  attempt: number,
): readonly WaveConstructiveSpec[] {
  return bp.extraWaveTriplets.map((wTriplets, wIdx) => {
    const knobs = deriveWaveKnobs(bp, attempt, wIdx + 1);
    return {
      cols: bp.cols,
      rows: bp.rows,
      layerCount: Math.max(3, bp.layerCount - 1),
      triplets: wTriplets,
      sideStackCount: bp.sideStackCount,
      typeCount: Math.min(wTriplets, knobs.typeCount),
      preferredCategories: bp.preferredCategories,
      shapeMask: SHAPES_CYCLE[(wIdx + 2) % SHAPES_CYCLE.length] ?? "standard_pyramid",
      obstacles: wIdx === 0 && bp.obstacles.length > 0 ? [bp.obstacles[0] ?? "Z2"] : [],
      stickyCount: Math.max(0, bp.stickyCount - 2),
      folderCount: bp.folderCount > 0 ? 1 : 0,
      interleaveWidth: knobs.interleaveWidth,
      mixRatio: knobs.mixRatio,
      chainDepthBias: knobs.chainBias,
      seed: (bp.design.stageNumber * 131071 + attempt * 7919 + (wIdx + 1) * 9973) >>> 0,
    };
  });
}

function checkSawtoothRelation(
  role: DifficultyDesignEntry["role"],
  winRate: number,
  prevWin: number,
): boolean {
  if (role === "spike" || role === "boss") return winRate <= prevWin - 0.02;
  if (role === "breather") return winRate >= prevWin + 0.025;
  return true;
}

function buildAttemptSpec(
  bp: StageBuildBlueprint,
  attempt: number,
  knobs: ReturnType<typeof deriveWaveKnobs>,
): ConstructiveSpec {
  const fallbackShape = !bp.exactPyramid && attempt > 320 ? "standard_pyramid" : bp.shapeMask;
  const baseSpec: ConstructiveSpec = {
    id: bp.id,
    index: bp.design.stageNumber - 1,
    chapter: bp.design.chapter,
    stageNumber: bp.design.stageNumber,
    title: bp.title,
    adProtected: bp.design.stageNumber <= 3,
    isBoss: bp.design.role === "boss",
    shapeMask: fallbackShape,
    cols: bp.cols,
    rows: bp.rows,
    layerCount: bp.layerCount,
    triplets: bp.triplets,
    sideStackCount: bp.sideStackCount,
    exactPyramid: bp.exactPyramid,
    typeCount: knobs.typeCount,
    preferredCategories: bp.preferredCategories,
    obstacles: bp.obstacles,
    stickyCount: bp.stickyCount,
    folderCount: bp.folderCount,
    interleaveWidth: knobs.interleaveWidth,
    mixRatio: knobs.mixRatio,
    chainDepthBias: knobs.chainBias,
    seed: (bp.design.stageNumber * 104729 + attempt * 6151) >>> 0,
    extraWaveSpecs: buildExtraWavesForAttempt(bp, attempt),
  };
  return bp.fixedItemPool ? { ...baseSpec, fixedItemPool: bp.fixedItemPool } : baseSpec;
}

function passesBotDifficultyGates(
  bp: StageBuildBlueprint,
  stats: ReturnType<typeof simulateBotWinStats>,
  prevWin: number,
): boolean {
  if (stats.distinctTypes < bp.design.minTypes) return false;
  if (bp.design.stageNumber >= 3 && stats.tacticianWinRate <= stats.noviceWinRate) return false;
  if (stats.weightedWinRate < bp.design.minWin || stats.weightedWinRate > bp.design.maxWin) {
    return false;
  }
  return checkSawtoothRelation(bp.design.role, stats.weightedWinRate, prevWin);
}

function tryCraftAttempt(
  bp: StageBuildBlueprint,
  attempt: number,
  prevWin: number,
  bestDist: number,
): { readonly cfg: AsciiLevelConfig; readonly winRate: number } | null {
  const knobs = deriveWaveKnobs(bp, attempt, 0);
  const raw = buildConstructiveLevel(buildAttemptSpec(bp, attempt, knobs));
  if (!raw) return null;

  const stats = simulateBotWinStats(raw, 120);
  if (!passesBotDifficultyGates(bp, stats, prevWin)) return null;

  const dist = Math.abs(stats.weightedWinRate - bp.design.targetWin);
  if (dist >= bestDist || !solveLevel(raw).solvable) return null;
  return { cfg: raw, winRate: stats.weightedWinRate };
}

function decorateStage(bp: StageBuildBlueprint, cfg: AsciiLevelConfig): AsciiLevelConfig {
  const withBand: AsciiLevelConfig = {
    ...cfg,
    difficultyBand: {
      minBotWinRate: bp.design.minWin,
      maxBotWinRate: bp.design.maxWin,
    },
  };
  if (bp.design.stageNumber === 1) return { ...withBand, tutorialMode: "first_match" };
  if (bp.design.stageNumber === 2) return { ...withBand, tutorialMode: "blocker_lesson" };
  if (bp.design.stageNumber === 3) return { ...withBand, tutorialMode: "tray_pressure" };
  if (bp.design.stageNumber === 4) return { ...withBand, tutorialMode: "undo_intro" };
  return withBand;
}

function craftSingleStage(
  bp: StageBuildBlueprint,
  prevWin: number,
): { readonly cfg: AsciiLevelConfig; readonly winRate: number } {
  let bestCfg: AsciiLevelConfig | null = null;
  let bestWin = 0;
  let bestDist = Number.POSITIVE_INFINITY;

  for (let attempt = 1; attempt <= 480; attempt += 1) {
    const res = tryCraftAttempt(bp, attempt, prevWin, bestDist);
    if (!res) continue;
    bestCfg = res.cfg;
    bestWin = res.winRate;
    bestDist = Math.abs(res.winRate - bp.design.targetWin);
    if (bestDist <= 0.015) break;
  }

  if (!bestCfg) {
    throw new Error(
      `Failed to craft ${bp.id} (${bp.design.role}) in [${bp.design.minWin}, ${bp.design.maxWin}] (prev=${prevWin.toFixed(2)})`,
    );
  }
  return { cfg: decorateStage(bp, bestCfg), winRate: bestWin };
}

function main(): void {
  const blueprints = Array.from({ length: 80 }, (_, idx) => buildBlueprint(idx));
  const outDir = path.resolve(process.cwd(), "assets/levels");
  fs.mkdirSync(outDir, { recursive: true });

  fs.writeFileSync(
    path.join(outDir, "difficulty-curve.json"),
    `${JSON.stringify(
      blueprints.map((b) => b.design),
      null,
      2,
    )}\n`,
  );

  const allLevels: AsciiLevelConfig[] = [];
  let prevWin = 1.0;

  for (const bp of blueprints) {
    const res = craftSingleStage(bp, prevWin);
    prevWin = res.winRate;
    allLevels.push(res.cfg);
    const waves = 1 + (res.cfg.extraWaves?.length ?? 0);
    process.stdout.write(
      `[craft] #${String(res.cfg.stageNumber).padStart(2, "0")} Ch${res.cfg.chapter} [${bp.design.role.padEnd(10, " ")}] ${res.cfg.title} | Waves=${waves} Stacks=${bp.sideStackCount} Target=${(bp.design.targetWin * 100).toFixed(1)}% Actual=${(res.winRate * 100).toFixed(1)}%\n`,
    );
  }

  for (const ch of [1, 2, 3, 4, 5] as const) {
    const chLevels = allLevels.filter((l) => l.chapter === ch);
    fs.writeFileSync(path.join(outDir, `ch${ch}.json`), `${JSON.stringify(chLevels, null, 2)}\n`);
  }
}

if (process.argv[1]?.endsWith("craft-levels.ts")) {
  main();
}
