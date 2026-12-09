import fs from "node:fs";
import path from "node:path";
import type { AsciiLevelConfig, ChapterId } from "../src/configs/types";
import { buildConstructiveLevel } from "../src/core/constructive-builder";
import { simulateBotWinStats, solveLevel } from "../src/core/solver";

interface StageSpec {
  readonly index: number;
  readonly stageNumber: number;
  readonly chapter: ChapterId;
  readonly id: string;
  readonly title: string;
  readonly cols: number;
  readonly rows: number;
  readonly layerCount: number;
  readonly triplets: number;
  readonly baseTypes: number;
  readonly obstacles: readonly string[];
  readonly stickyCount: number;
  readonly baseInterleave: number;
  readonly chainBias: number;
  readonly targetWin: number;
}

const STAGE_TITLES: readonly string[] = [
  // 第一章 · 晨光初理 (1-20)
  "晨间热饮",
  "叠放初探",
  "纸盒归位",
  "笔筒整理",
  "阳光窗台",
  "手账角落",
  "便签排排",
  "回形针盒",
  "桌面绿意",
  "小仙人掌",
  "胶带滚滚",
  "橡皮擦擦",
  "书签夹页",
  "水杯垫好",
  "抽屉一角",
  "午间微风",
  "花茶飘香",
  "笔记本叠",
  "台灯暖光",
  "整洁书桌",
  // 第二章 · 抽屉寻宝 (21-40)
  "神秘便签",
  "抽屉深处",
  "旧明信片",
  "彩色夹子",
  "零钱罐子",
  "备用电池",
  "耳机绕线",
  "贴纸收集",
  "迷你印章",
  "钥匙挂扣",
  "口袋记事",
  "糖果铁盒",
  "折纸小船",
  "压花书页",
  "木质笔架",
  "眼镜绒盒",
  "拍立得照",
  "纪念票根",
  "幸运硬币",
  "抽屉焕新",
  // 第三章 · 午后茶歇 (41-60)
  "午睡橘猫",
  "呼噜小憩",
  "冰镇柠檬",
  "曲奇饼干",
  "焦糖拿铁",
  "百叶窗影",
  "懒腰时刻",
  "猫爪肉垫",
  "红茶方糖",
  "小憩片刻",
  "果干小碟",
  "暖阳晒背",
  "薄荷糖盒",
  "奶泡绵绵",
  "窗边麻雀",
  "微风拂页",
  "蜂蜜柚子",
  "松软靠垫",
  "茶香袅袅",
  "元气满满",
  // 第四章 · 杂物叠叠 (61-80)
  "快递拆箱",
  "层层纸盒",
  "气泡膜响",
  "杂志高摞",
  "画册堆叠",
  "收纳篮满",
  "桌面迷宫",
  "双层书立",
  "礼品丝带",
  "牛皮纸袋",
  "卡片分类",
  "夹层寻物",
  "满满当当",
  "错落有致",
  "角落寻宝",
  "叠高挑战",
  "抽丝剥茧",
  "步步腾空",
  "柳暗花明",
  "豁然开朗",
  // 第五章 · 收纳大师 (81-100)
  "百宝箱开",
  "五层高塔",
  "眼疾手快",
  "丝滑连消",
  "精打细算",
  "全局统筹",
  "层峦叠嶂",
  "慧眼识珠",
  "行云流水",
  "游刃有余",
  "寸土寸金",
  "环环相扣",
  "妙手回春",
  "滴水不漏",
  "一气呵成",
  "炉火纯青",
  "登峰造极",
  "万象归整",
  "尘埃落定",
  "百关满贯",
];

function computeBoardGeometry(stageNumber: number): {
  readonly cols: number;
  readonly rows: number;
  readonly layerCount: number;
  readonly triplets: number;
} {
  if (stageNumber === 3) return { cols: 4, rows: 4, layerCount: 2, triplets: 8 };
  if (stageNumber === 4) return { cols: 4, rows: 4, layerCount: 3, triplets: 9 };
  if (stageNumber <= 10) {
    return { cols: 4, rows: 4, layerCount: 3, triplets: 10 + Math.floor((stageNumber - 5) / 2) };
  }
  if (stageNumber <= 20) {
    return { cols: 5, rows: 5, layerCount: 3, triplets: 13 + Math.floor((stageNumber - 11) / 4) };
  }
  if (stageNumber <= 40) {
    return { cols: 5, rows: 5, layerCount: 4, triplets: 15 + Math.floor((stageNumber - 21) / 6) };
  }
  if (stageNumber <= 60) {
    return { cols: 5, rows: 5, layerCount: 4, triplets: 18 + Math.floor((stageNumber - 41) / 6) };
  }
  if (stageNumber <= 80) {
    return { cols: 5, rows: 6, layerCount: 5, triplets: 21 + Math.floor((stageNumber - 61) / 6) };
  }
  return { cols: 6, rows: 6, layerCount: 5, triplets: 24 + Math.floor((stageNumber - 81) / 5) };
}

function computeObstacles(stageNumber: number): readonly string[] {
  if (stageNumber < 41) return [];
  if (stageNumber <= 50) return ["Z2"];
  if (stageNumber <= 65) return ["Z3"];
  if (stageNumber <= 80) return stageNumber % 2 === 0 ? ["Z2", "Z4"] : ["Z4"];
  return stageNumber >= 91 ? ["Z3", "Z5"] : ["Z5"];
}

function computeStickyCount(stageNumber: number): number {
  if (stageNumber < 21) return 0;
  if (stageNumber <= 40) return 2 + Math.floor((stageNumber - 21) / 6);
  if (stageNumber <= 60) return 4 + Math.floor((stageNumber - 41) / 7);
  if (stageNumber <= 80) return 5 + Math.floor((stageNumber - 61) / 7);
  return 6 + Math.floor((stageNumber - 81) / 6);
}

function buildStageSpec(index: number): StageSpec {
  const stageNumber = index + 1;
  const chapter = (Math.floor(index / 20) + 1) as ChapterId;
  const id = `stage-${String(stageNumber).padStart(3, "0")}`;
  const title = STAGE_TITLES[index] ?? `第${stageNumber}关`;
  const geo = computeBoardGeometry(stageNumber);
  const progress = (index - 2) / 97;
  const targetWin = Math.round((0.985 - progress * 0.945) * 10000) / 10000;
  const baseTypes = Math.min(12, Math.max(4, Math.round(4 + progress * 8)));
  const baseInterleave = Math.min(5, Math.max(1, Math.round(1.4 + progress * 3.6)));
  const chainBias = Math.min(0.97, Math.round((0.35 + progress * 0.62) * 100) / 100);

  return {
    index,
    stageNumber,
    chapter,
    id,
    title,
    cols: geo.cols,
    rows: geo.rows,
    layerCount: geo.layerCount,
    triplets: geo.triplets,
    baseTypes,
    obstacles: computeObstacles(stageNumber),
    stickyCount: computeStickyCount(stageNumber),
    baseInterleave,
    chainBias,
    targetWin,
  };
}

function decorateCraftedConfig(
  bestCfg: AsciiLevelConfig,
  bestWin: number,
  stageNumber: number,
): AsciiLevelConfig {
  const withBand: AsciiLevelConfig = {
    ...bestCfg,
    difficultyBand: {
      minBotWinRate: Math.max(0.002, Math.round((bestWin - 0.04) * 10000) / 10000),
      maxBotWinRate: Math.min(1, Math.round((bestWin + 0.04) * 10000) / 10000),
    },
  };
  if (stageNumber === 3) return { ...withBand, tutorialMode: "tray_pressure" };
  if (stageNumber === 4) return { ...withBand, tutorialMode: "undo_intro" };
  return withBand;
}

function deriveAttemptKnobs(
  spec: StageSpec,
  attempt: number,
): {
  readonly typeCount: number;
  readonly interleaveWidth: number;
  readonly mixRatio: number;
  readonly chainBias: number;
} {
  const typeShift = (attempt % 9) - 4;
  const widthShift = (Math.floor(attempt / 9) % 5) - 2;
  const mixStep = ((attempt * 37) % 10) / 10;
  const typeCount = Math.max(4, Math.min(12, Math.min(spec.triplets, spec.baseTypes + typeShift)));
  const interleaveWidth = Math.max(1, Math.min(5, spec.baseInterleave + widthShift));
  const mixRatio = Math.max(0.08, Math.min(1.0, 0.1 + mixStep * 0.9));
  const biasShift = ((attempt % 5) - 2) * 0.11;
  const chainBias = Math.max(0.1, Math.min(0.99, spec.chainBias + biasShift));
  return { typeCount, interleaveWidth, mixRatio, chainBias };
}

function trySingleCraftAttempt(
  spec: StageSpec,
  attempt: number,
  prevWinRate: number,
  bestDist: number,
  desired: number,
): { readonly cfg: AsciiLevelConfig; readonly winRate: number } | null {
  const knobs = deriveAttemptKnobs(spec, attempt);
  const raw = buildConstructiveLevel({
    id: spec.id,
    index: spec.index,
    chapter: spec.chapter,
    stageNumber: spec.stageNumber,
    title: spec.title,
    adProtected: spec.index <= 3,
    cols: spec.cols,
    rows: spec.rows,
    layerCount: spec.layerCount,
    triplets: spec.triplets,
    typeCount: knobs.typeCount,
    obstacles: spec.obstacles,
    stickyCount: spec.stickyCount,
    interleaveWidth: knobs.interleaveWidth,
    mixRatio: knobs.mixRatio,
    chainDepthBias: knobs.chainBias,
    seed: ((spec.index + 1) * 104729 + attempt * 7919) >>> 0,
  });
  if (!raw) return null;

  const stats = simulateBotWinStats(raw, 400);
  const maxAllowed = prevWinRate - 0.0024;
  const floorRemain = (99 - spec.index) * 0.0026 + 0.008;
  if (stats.botWinRate > maxAllowed || stats.botWinRate < floorRemain) return null;
  if (Math.abs(stats.botWinRate - desired) >= bestDist) return null;
  if (!solveLevel(raw).solvable) return null;

  return { cfg: raw, winRate: stats.botWinRate };
}

function findCraftedLevel(
  spec: StageSpec,
  prevWinRate: number,
): {
  readonly cfg: AsciiLevelConfig;
  readonly winRate: number;
} {
  const desired = Math.min(spec.targetWin, prevWinRate - 0.005);
  let bestCfg: AsciiLevelConfig | null = null;
  let bestWin = 0;
  let bestDist = Number.POSITIVE_INFINITY;

  for (let attempt = 1; attempt <= 420; attempt += 1) {
    const candidate = trySingleCraftAttempt(spec, attempt, prevWinRate, bestDist, desired);
    if (!candidate) continue;

    bestDist = Math.abs(candidate.winRate - desired);
    bestCfg = candidate.cfg;
    bestWin = candidate.winRate;
    if (bestDist <= 0.006) break;
  }

  if (!bestCfg) {
    throw new Error(
      `Failed to craft ${spec.id} below ${(prevWinRate * 100).toFixed(2)}% (target ${(desired * 100).toFixed(2)}%)`,
    );
  }
  return { cfg: decorateCraftedConfig(bestCfg, bestWin, spec.stageNumber), winRate: bestWin };
}

function buildHandcraftedOnboarding(): readonly [AsciiLevelConfig, AsciiLevelConfig] {
  const stage001: AsciiLevelConfig = {
    id: "stage-001",
    index: 0,
    chapter: 1,
    stageNumber: 1,
    title: STAGE_TITLES[0] ?? "晨间热饮",
    adProtected: true,
    tutorialMode: "first_match",
    cols: 4,
    rows: 3,
    layers: [
      ["A B A B", ". C C C", "B A B A"],
      ["A B .", ". A B"],
    ],
    legend: { A: "coffee_cup", B: "rubber_duck", C: "sticky_note" },
    difficultyBand: { minBotWinRate: 0.99, maxBotWinRate: 1.0 },
  };

  const stage002: AsciiLevelConfig = {
    id: "stage-002",
    index: 1,
    chapter: 1,
    stageNumber: 2,
    title: STAGE_TITLES[1] ?? "叠放初探",
    adProtected: true,
    tutorialMode: "blocker_lesson",
    cols: 4,
    rows: 4,
    layers: [
      ["A . A .", "C C . C", "B . B .", ". C . A"],
      ["B A B", "A C A", "B C B"],
    ],
    legend: { A: "coffee_cup", B: "wireless_mouse", C: "desk_cactus" },
    difficultyBand: { minBotWinRate: 0.99, maxBotWinRate: 1.0 },
  };
  return [stage001, stage002];
}

function main(): void {
  const [s1, s2] = buildHandcraftedOnboarding();
  const allLevels: AsciiLevelConfig[] = [s1, s2];
  let prevWinRate = 1.0;

  for (let idx = 2; idx < 100; idx += 1) {
    const spec = buildStageSpec(idx);
    const res = findCraftedLevel(spec, prevWinRate);
    prevWinRate = res.winRate;
    allLevels.push(res.cfg);
    process.stdout.write(
      `[craft] #${String(res.cfg.stageNumber).padStart(3, "0")} Ch${res.cfg.chapter} ${res.cfg.id} (${res.cfg.title}) | ${res.cfg.cols}x${res.cfg.rows}xL${res.cfg.layers.length} Items=${spec.triplets * 3} | BotWin=${(res.winRate * 100).toFixed(2)}%\n`,
    );
  }

  const outDir = path.resolve(process.cwd(), "assets/levels");
  fs.mkdirSync(outDir, { recursive: true });
  for (const ch of [1, 2, 3, 4, 5] as const) {
    const chapterLevels = allLevels.filter((l) => l.chapter === ch);
    fs.writeFileSync(
      path.join(outDir, `ch${ch}.json`),
      `${JSON.stringify(chapterLevels, null, 2)}\n`,
    );
  }
}

main();
