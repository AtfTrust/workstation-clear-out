import fs from "node:fs";
import path from "node:path";
import type { AsciiLevelConfig, ChapterId, ItemSuiteId } from "../src/configs/types";
import {
  type ShapeMaskId,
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
  readonly baseTypes: number;
  readonly preferredSuites: readonly ItemSuiteId[];
  readonly shapeMask: ShapeMaskId;
  readonly obstacles: readonly string[];
  readonly stickyCount: number;
  readonly folderCount: number;
  readonly urgentCount: number;
  readonly parTimeSec: number;
  readonly extraWaveTriplets: readonly number[];
}

const STAGE_TITLES: readonly string[] = [
  "早八热美式",
  "找不着工牌",
  "便签贴满屏",
  "晨会发资料",
  "订书机卡钉",
  "带教姐奶茶",
  "复印机排队",
  "回形针撒了",
  "借个充电宝",
  "桌面理顺了",
  "新领的鼠标",
  "午饭点外卖",
  "快递到前台",
  "周报憋不出",
  "周五盼下班",
  "部门晨会大清场",
  "合同催盖章",
  "U盘忘拔了",
  "便签盖密件",
  "三层档案夹",
  "客户临时改",
  "群里狂艾特",
  "红章找不着",
  "会议室被抢",
  "冰美式续命",
  "改回第一版",
  "报销贴发票",
  "蛋挞分一半",
  "打印二十份",
  "签字排长队",
  "死线前交稿",
  "甲方第八版方案",
  "橘猫占键盘",
  "茶水间拼单",
  "珍珠吸不动",
  "午睡敷眼罩",
  "猫压着合同",
  "微波炉叮饭",
  "分装下午茶",
  "薄荷糖提神",
  "偷摸捏黄鸭",
  "护手霜借用",
  "保温杯泡茶",
  "猫打呼噜声",
  "零食藏抽屉",
  "靠垫软乎乎",
  "躲进楼梯间",
  "全组拼单大派送",
  "老板塞急件",
  "发票差十块",
  "算盘敲冒烟",
  "快递拆满地",
  "胶带封大箱",
  "急单限步清",
  "财务催报销",
  "汽水喝两罐",
  "电脑弹更新",
  "电量剩一格",
  "双线赶工期",
  "满桌加急章",
  "电梯等半天",
  "搭把手救急",
  "踩点冲打卡",
  "月底封账冲刺夜",
  "升职换大桌",
  "落地窗阳光",
  "四组全开工",
  "跨部门救急",
  "百份合同堆",
  "双猫齐午睡",
  "连环急件潮",
  "茶歇犒劳局",
  "档案高成山",
  "谈妥大客户",
  "全员发奖金",
  "清完旧台账",
  "打包搬新座",
  "准点六点整",
  "潇洒刷门禁",
  "年终奖大满贯",
];

const CHAPTER_SUITES: Readonly<Record<1 | 2 | 3 | 4 | 5, readonly ItemSuiteId[]>> = {
  1: ["tea_break", "paperwork"],
  2: ["paperwork", "digital_gear", "tea_break"],
  3: ["tea_break", "cozy_slack"],
  4: ["paperwork", "digital_gear"],
  5: ["tea_break", "paperwork", "digital_gear", "cozy_slack"],
};

const SHAPES_CYCLE: readonly ShapeMaskId[] = [
  "standard",
  "keyboard",
  "coffee",
  "twin_towers",
  "courtyard",
  "cat_face",
];

function resolveStageRole(
  posInChapter: number,
  stageNumber: number,
): DifficultyDesignEntry["role"] {
  if (stageNumber <= 2) return "onboarding";
  if (posInChapter === 16) return "boss";
  if (posInChapter === 5 || posInChapter === 11) return "spike";
  if (posInChapter === 6 || posInChapter === 12) return "breather";
  if (posInChapter === 15) return "gauntlet";
  return "normal";
}

const ROLE_WIN_OFFSET: Readonly<Record<DifficultyDesignEntry["role"], number>> = {
  onboarding: 0,
  normal: 0,
  spike: -0.08,
  breather: 0.085,
  gauntlet: -0.055,
  boss: -0.13,
};

function computeAuthoredTargetWin(
  chapter: number,
  posInChapter: number,
  role: DifficultyDesignEntry["role"],
): number {
  if (chapter === 1 && posInChapter === 1) return 0.92;
  if (chapter === 1 && posInChapter === 2) return 0.86;

  const chBase = 0.78 - (chapter - 1) * 0.12;
  const slope = ((posInChapter - 1) / 15) * 0.13;
  const target = chBase - slope + ROLE_WIN_OFFSET[role];
  return Math.max(0.06, Math.min(0.95, Math.round(target * 1000) / 1000));
}

function buildDesignEntry(index: number): DifficultyDesignEntry {
  const stageNumber = index + 1;
  const chapter = (Math.floor(index / 16) + 1) as 1 | 2 | 3 | 4 | 5;
  const pos = (index % 16) + 1;
  const role = resolveStageRole(pos, stageNumber);
  const targetWin = computeAuthoredTargetWin(chapter, pos, role);
  const downMargin = role === "boss" ? 0.16 : 0.095;
  const upMargin = role === "boss" ? 0.12 : 0.095;
  const minTypes = stageNumber <= 2 ? 6 : chapter === 1 ? 8 : Math.min(16, 7 + chapter * 2);

  return {
    stageNumber,
    chapter,
    role,
    targetWin,
    minWin: Math.max(0.02, Math.round((targetWin - downMargin) * 1000) / 1000),
    maxWin: Math.min(1.0, Math.round((targetWin + upMargin) * 1000) / 1000),
    minTypes,
  };
}

function resolveChapterObstacles(
  chapter: 1 | 2 | 3 | 4 | 5,
  pos: number,
  isBoss: boolean,
): string[] {
  if (chapter <= 2) return [];
  if (chapter === 3) return [pos >= 9 ? "Z3" : "Z2"];
  if (chapter === 4) return ["Z3"];
  const primary = pos >= 8 || isBoss ? "Z4" : "Z3";
  return isBoss ? [primary, "Z2"] : [primary];
}

function resolveChapterMechanics(
  chapter: 1 | 2 | 3 | 4 | 5,
  pos: number,
  isBoss: boolean,
): {
  readonly obstacles: readonly string[];
  readonly stickyCount: number;
  readonly folderCount: number;
  readonly urgentCount: number;
} {
  const bossExtra = isBoss ? 2 : 0;
  const stickyCount = chapter >= 2 ? 3 + Math.floor(pos / 4) + bossExtra : 0;
  const folderCount = chapter >= 2 ? 1 + Math.floor(pos / 6) + (isBoss ? 1 : 0) : 0;
  const urgentCount = chapter >= 4 ? 2 + Math.floor(pos / 6) + bossExtra : 0;
  return {
    obstacles: resolveChapterObstacles(chapter, pos, isBoss),
    stickyCount,
    folderCount,
    urgentCount,
  };
}

function resolveGridDimensions(
  stageNumber: number,
  ch: 1 | 2 | 3 | 4 | 5,
  pos: number,
): { readonly cols: number; readonly rows: number; readonly layerCount: number } {
  if (stageNumber === 1) return { cols: 4, rows: 4, layerCount: 2 };
  if (stageNumber === 2) return { cols: 5, rows: 4, layerCount: 3 };
  if (ch === 1 && pos <= 6) return { cols: 5, rows: 5, layerCount: 4 };
  return { cols: 6, rows: 6, layerCount: ch <= 3 ? 4 : 5 };
}

function resolveWaveTriplets(
  stageNumber: number,
  ch: 1 | 2 | 3 | 4 | 5,
  pos: number,
  isBoss: boolean,
): { readonly triplets: number; readonly extraWaveTriplets: readonly number[] } {
  if (stageNumber === 1) return { triplets: 7, extraWaveTriplets: [] };
  if (stageNumber === 2) return { triplets: 10, extraWaveTriplets: [] };

  const base = Math.min(26, 13 + (ch - 1) * 3 + Math.floor(pos / 4));
  if (!isBoss) return { triplets: base, extraWaveTriplets: [] };

  const extra =
    ch <= 3 ? [Math.max(12, base - 4)] : [Math.max(13, base - 5), Math.max(12, base - 7)];
  return { triplets: Math.max(14, base - 3), extraWaveTriplets: extra };
}

function buildBlueprint(index: number): StageBuildBlueprint {
  const design = buildDesignEntry(index);
  const ch = design.chapter as 1 | 2 | 3 | 4 | 5;
  const pos = (index % 16) + 1;
  const isBoss = design.role === "boss";
  const mech = resolveChapterMechanics(ch, pos, isBoss);
  const dims = resolveGridDimensions(design.stageNumber, ch, pos);
  const waves = resolveWaveTriplets(design.stageNumber, ch, pos, isBoss);
  const totalTriplets = waves.triplets + waves.extraWaveTriplets.reduce((a, b) => a + b, 0);
  const parTimeSec = Math.min(320, Math.max(65, Math.round(42 + totalTriplets * 3.8)));
  const shapeMask: ShapeMaskId =
    design.stageNumber <= 2
      ? "standard"
      : (SHAPES_CYCLE[(index + ch) % SHAPES_CYCLE.length] ?? "standard");

  return {
    design,
    id: `stage-${String(design.stageNumber).padStart(3, "0")}`,
    title: STAGE_TITLES[index] ?? `第${design.stageNumber}关`,
    cols: dims.cols,
    rows: dims.rows,
    layerCount: dims.layerCount,
    triplets: waves.triplets,
    baseTypes: Math.min(20, design.minTypes + Math.floor(pos / 4)),
    preferredSuites: CHAPTER_SUITES[ch],
    shapeMask,
    obstacles: mech.obstacles,
    stickyCount: mech.stickyCount,
    folderCount: mech.folderCount,
    urgentCount: mech.urgentCount,
    parTimeSec,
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
  const typeShift = (a % 9) - 3;
  const typeCount = Math.max(
    bp.design.minTypes,
    Math.min(22, Math.min(bp.triplets, bp.baseTypes + typeShift)),
  );
  const isBoss = bp.design.role === "boss";
  const effectiveTarget = isBoss
    ? bp.design.targetWin ** (1 / (1 + bp.extraWaveTriplets.length))
    : bp.design.targetWin;
  const targetHardness = Math.max(0, 1 - effectiveTarget);
  const centerWidth = 1 + Math.round(targetHardness * 4);
  const widthShift = (Math.floor(a / 9) % 5) - 2;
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
      typeCount: Math.min(wTriplets, knobs.typeCount),
      preferredSuites: bp.preferredSuites,
      shapeMask: SHAPES_CYCLE[(wIdx + 2) % SHAPES_CYCLE.length] ?? "standard",
      obstacles: wIdx === 0 && bp.obstacles.length > 0 ? [bp.obstacles[0] ?? "Z2"] : [],
      stickyCount: Math.max(0, bp.stickyCount - 2),
      folderCount: bp.folderCount > 0 ? 1 : 0,
      urgentCount: bp.urgentCount > 0 ? 1 : 0,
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

function tryCraftAttempt(
  bp: StageBuildBlueprint,
  attempt: number,
  prevWin: number,
  bestDist: number,
): { readonly cfg: AsciiLevelConfig; readonly winRate: number } | null {
  const knobs = deriveWaveKnobs(bp, attempt, 0);
  const extraWaveSpecs = buildExtraWavesForAttempt(bp, attempt);
  const raw = buildConstructiveLevel({
    id: bp.id,
    index: bp.design.stageNumber - 1,
    chapter: bp.design.chapter,
    stageNumber: bp.design.stageNumber,
    title: bp.title,
    adProtected: bp.design.stageNumber <= 3,
    isBoss: bp.design.role === "boss",
    parTimeSec: bp.parTimeSec,
    shapeMask: attempt > 220 ? "standard" : bp.shapeMask,
    cols: bp.cols,
    rows: bp.rows,
    layerCount: bp.layerCount,
    triplets: bp.triplets,
    typeCount: knobs.typeCount,
    preferredSuites: bp.preferredSuites,
    obstacles: bp.obstacles,
    stickyCount: bp.stickyCount,
    folderCount: bp.folderCount,
    urgentCount: bp.urgentCount,
    interleaveWidth: knobs.interleaveWidth,
    mixRatio: knobs.mixRatio,
    chainDepthBias: knobs.chainBias,
    seed: (bp.design.stageNumber * 104729 + attempt * 6151) >>> 0,
    extraWaveSpecs,
  });
  if (!raw) return null;

  const stats = simulateBotWinStats(raw, 120);
  if (stats.distinctTypes < bp.design.minTypes) return null;
  if (bp.design.stageNumber >= 3 && stats.tacticianWinRate <= stats.noviceWinRate) return null;
  if (stats.weightedWinRate < bp.design.minWin || stats.weightedWinRate > bp.design.maxWin) {
    return null;
  }
  if (!checkSawtoothRelation(bp.design.role, stats.weightedWinRate, prevWin)) return null;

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

  for (let attempt = 1; attempt <= 380; attempt += 1) {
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
      `[craft] #${String(res.cfg.stageNumber).padStart(2, "0")} Ch${res.cfg.chapter} [${bp.design.role.padEnd(10, " ")}] ${res.cfg.title} | Waves=${waves} Target=${(bp.design.targetWin * 100).toFixed(1)}% Actual=${(res.winRate * 100).toFixed(1)}%\n`,
    );
  }

  for (const ch of [1, 2, 3, 4, 5] as const) {
    const chLevels = allLevels.filter((l) => l.chapter === ch);
    fs.writeFileSync(path.join(outDir, `ch${ch}.json`), `${JSON.stringify(chLevels, null, 2)}\n`);
  }
}

main();
