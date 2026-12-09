import fs from "node:fs";
import path from "node:path";
import type { AsciiLevelConfig, ChapterId } from "../src/configs/types";
import { buildConstructiveLevel } from "../src/core/constructive-builder";
import { auditLevelDifficulty } from "../src/core/solver";

interface LevelTarget {
  readonly id: string;
  readonly index: number;
  readonly chapter: ChapterId;
  readonly stageNumber: number;
  readonly title: string;
  readonly cols: number;
  readonly rows: number;
  readonly layerCount: number;
  readonly triplets: number;
  readonly typeCount: number;
  readonly obstacles: readonly string[];
  readonly stickyCount: number;
  readonly interleaveWidth: number;
  readonly chainBias: number;
  readonly targetWin: number;
}

const TARGETS: readonly LevelTarget[] = [
  {
    id: "stage-03",
    index: 2,
    chapter: 1,
    stageNumber: 3,
    title: "收纳盒",
    cols: 4,
    rows: 3,
    layerCount: 2,
    triplets: 4,
    typeCount: 4,
    obstacles: [],
    stickyCount: 0,
    interleaveWidth: 1,
    chainBias: 0.45,
    targetWin: 0.94,
  },
  {
    id: "stage-04",
    index: 3,
    chapter: 1,
    stageNumber: 4,
    title: "后悔药",
    cols: 4,
    rows: 4,
    layerCount: 2,
    triplets: 5,
    typeCount: 5,
    obstacles: [],
    stickyCount: 0,
    interleaveWidth: 2,
    chainBias: 0.5,
    targetWin: 0.88,
  },
  {
    id: "stage-05",
    index: 4,
    chapter: 1,
    stageNumber: 5,
    title: "下午茶",
    cols: 4,
    rows: 4,
    layerCount: 2,
    triplets: 6,
    typeCount: 6,
    obstacles: [],
    stickyCount: 0,
    interleaveWidth: 2,
    chainBias: 0.58,
    targetWin: 0.81,
  },
  {
    id: "stage-06",
    index: 5,
    chapter: 1,
    stageNumber: 6,
    title: "键盘区",
    cols: 4,
    rows: 4,
    layerCount: 3,
    triplets: 7,
    typeCount: 6,
    obstacles: [],
    stickyCount: 0,
    interleaveWidth: 2,
    chainBias: 0.65,
    targetWin: 0.74,
  },
  {
    id: "stage-07",
    index: 6,
    chapter: 1,
    stageNumber: 7,
    title: "抽屉角",
    cols: 4,
    rows: 4,
    layerCount: 3,
    triplets: 7,
    typeCount: 7,
    obstacles: [],
    stickyCount: 0,
    interleaveWidth: 3,
    chainBias: 0.7,
    targetWin: 0.67,
  },
  {
    id: "stage-08",
    index: 7,
    chapter: 1,
    stageNumber: 8,
    title: "文件堆",
    cols: 4,
    rows: 4,
    layerCount: 3,
    triplets: 8,
    typeCount: 7,
    obstacles: [],
    stickyCount: 0,
    interleaveWidth: 3,
    chainBias: 0.75,
    targetWin: 0.6,
  },
  {
    id: "stage-09",
    index: 8,
    chapter: 1,
    stageNumber: 9,
    title: "整洁桌面",
    cols: 4,
    rows: 4,
    layerCount: 3,
    triplets: 8,
    typeCount: 8,
    obstacles: [],
    stickyCount: 0,
    interleaveWidth: 3,
    chainBias: 0.8,
    targetWin: 0.53,
  },
  {
    id: "stage-10",
    index: 9,
    chapter: 2,
    stageNumber: 10,
    title: "盲盒便签",
    cols: 4,
    rows: 4,
    layerCount: 3,
    triplets: 8,
    typeCount: 8,
    obstacles: [],
    stickyCount: 3,
    interleaveWidth: 3,
    chainBias: 0.82,
    targetWin: 0.46,
  },
  {
    id: "stage-11",
    index: 10,
    chapter: 2,
    stageNumber: 11,
    title: "待办堆",
    cols: 4,
    rows: 5,
    layerCount: 3,
    triplets: 9,
    typeCount: 8,
    obstacles: [],
    stickyCount: 4,
    interleaveWidth: 3,
    chainBias: 0.85,
    targetWin: 0.4,
  },
  {
    id: "stage-12",
    index: 11,
    chapter: 2,
    stageNumber: 12,
    title: "双层夹",
    cols: 4,
    rows: 5,
    layerCount: 3,
    triplets: 9,
    typeCount: 9,
    obstacles: [],
    stickyCount: 5,
    interleaveWidth: 4,
    chainBias: 0.88,
    targetWin: 0.34,
  },
  {
    id: "stage-13",
    index: 12,
    chapter: 2,
    stageNumber: 13,
    title: "午休橘猫",
    cols: 4,
    rows: 5,
    layerCount: 3,
    triplets: 9,
    typeCount: 9,
    obstacles: ["Z2"],
    stickyCount: 4,
    interleaveWidth: 4,
    chainBias: 0.9,
    targetWin: 0.28,
  },
  {
    id: "stage-14",
    index: 13,
    chapter: 2,
    stageNumber: 14,
    title: "呼噜声",
    cols: 4,
    rows: 5,
    layerCount: 4,
    triplets: 10,
    typeCount: 9,
    obstacles: ["Z3"],
    stickyCount: 5,
    interleaveWidth: 4,
    chainBias: 0.92,
    targetWin: 0.23,
  },
  {
    id: "stage-15",
    index: 14,
    chapter: 2,
    stageNumber: 15,
    title: "零食角",
    cols: 4,
    rows: 5,
    layerCount: 4,
    triplets: 10,
    typeCount: 10,
    obstacles: ["Z3"],
    stickyCount: 6,
    interleaveWidth: 4,
    chainBias: 0.94,
    targetWin: 0.18,
  },
  {
    id: "stage-16",
    index: 15,
    chapter: 2,
    stageNumber: 16,
    title: "满桌杂物",
    cols: 5,
    rows: 5,
    layerCount: 4,
    triplets: 11,
    typeCount: 10,
    obstacles: ["Z3"],
    stickyCount: 6,
    interleaveWidth: 5,
    chainBias: 0.95,
    targetWin: 0.14,
  },
  {
    id: "stage-17",
    index: 16,
    chapter: 2,
    stageNumber: 17,
    title: "终极收纳",
    cols: 5,
    rows: 5,
    layerCount: 4,
    triplets: 11,
    typeCount: 11,
    obstacles: ["Z4"],
    stickyCount: 7,
    interleaveWidth: 5,
    chainBias: 0.96,
    targetWin: 0.09,
  },
  {
    id: "stage-18",
    index: 17,
    chapter: 2,
    stageNumber: 18,
    title: "完美工位",
    cols: 5,
    rows: 5,
    layerCount: 4,
    triplets: 12,
    typeCount: 12,
    obstacles: ["Z4"],
    stickyCount: 8,
    interleaveWidth: 5,
    chainBias: 0.98,
    targetWin: 0.05,
  },
];

function decorateCraftedConfig(
  bestCfg: AsciiLevelConfig,
  bestWin: number,
  targetId: string,
): AsciiLevelConfig {
  const withBand: AsciiLevelConfig = {
    ...bestCfg,
    difficultyBand: {
      minBotWinRate: Math.max(0.005, Math.round((bestWin - 0.05) * 1000) / 1000),
      maxBotWinRate: Math.min(1, Math.round((bestWin + 0.05) * 1000) / 1000),
    },
  };
  if (targetId === "stage-03") return { ...withBand, tutorialMode: "tray_pressure" };
  if (targetId === "stage-04") return { ...withBand, tutorialMode: "undo_intro" };
  return withBand;
}

function trySingleCraftAttempt(
  target: LevelTarget,
  attempt: number,
  prevWinRate: number,
): { readonly cfg: AsciiLevelConfig; readonly winRate: number } | null {
  const interleave =
    attempt % 3 === 0 ? Math.min(5, target.interleaveWidth + 1) : target.interleaveWidth;
  const layerAdj = attempt > 180 ? Math.min(5, target.layerCount + 1) : target.layerCount;
  const raw = buildConstructiveLevel({
    id: target.id,
    index: target.index,
    chapter: target.chapter,
    stageNumber: target.stageNumber,
    title: target.title,
    adProtected: target.index <= 3,
    cols: target.cols,
    rows: target.rows,
    layerCount: layerAdj,
    triplets: target.triplets,
    typeCount: target.typeCount,
    obstacles: target.obstacles,
    stickyCount: target.stickyCount,
    interleaveWidth: interleave,
    chainDepthBias: target.chainBias,
    seed: (target.index * 99991 + attempt * 7919) >>> 0,
  });
  if (!raw) return null;

  const audit = auditLevelDifficulty(raw, 400);
  if (!audit.solvable || audit.botWinRate >= prevWinRate - 0.015) return null;
  return { cfg: raw, winRate: audit.botWinRate };
}

function findCraftedLevel(
  target: LevelTarget,
  prevWinRate: number,
): {
  readonly cfg: AsciiLevelConfig;
  readonly winRate: number;
} {
  let bestCfg: AsciiLevelConfig | null = null;
  let bestWin = 0;
  let bestDist = Number.POSITIVE_INFINITY;

  for (let attempt = 1; attempt <= 320; attempt += 1) {
    const candidate = trySingleCraftAttempt(target, attempt, prevWinRate);
    if (!candidate) continue;

    const dist = Math.abs(candidate.winRate - target.targetWin);
    if (dist < bestDist) {
      bestDist = dist;
      bestCfg = candidate.cfg;
      bestWin = candidate.winRate;
      if (dist <= 0.025) break;
    }
  }

  if (!bestCfg) {
    throw new Error(`Failed to craft ${target.id} below ${(prevWinRate * 100).toFixed(1)}%`);
  }
  return { cfg: decorateCraftedConfig(bestCfg, bestWin, target.id), winRate: bestWin };
}

function main(): void {
  const stage01: AsciiLevelConfig = {
    id: "stage-01",
    index: 0,
    chapter: 1,
    stageNumber: 1,
    title: "热身",
    adProtected: true,
    tutorialMode: "first_match",
    cols: 3,
    rows: 3,
    layers: [[". . .", "A A A", ". . ."]],
    legend: { A: "coffee_cup" },
    difficultyBand: { minBotWinRate: 0.99, maxBotWinRate: 1.0 },
  };

  const stage02: AsciiLevelConfig = {
    id: "stage-02",
    index: 1,
    chapter: 1,
    stageNumber: 2,
    title: "叠放",
    adProtected: true,
    tutorialMode: "blocker_lesson",
    cols: 3,
    rows: 3,
    layers: [
      ["A . A", ". . .", "B . B"],
      ["B A", ". ."],
    ],
    legend: { A: "coffee_cup", B: "wireless_mouse" },
    difficultyBand: { minBotWinRate: 0.98, maxBotWinRate: 1.0 },
  };

  const allLevels: AsciiLevelConfig[] = [stage01, stage02];
  let prevWinRate = 1.0;

  for (const target of TARGETS) {
    const res = findCraftedLevel(target, prevWinRate);
    prevWinRate = res.winRate;
    allLevels.push(res.cfg);
    process.stdout.write(
      `[craft] #${String(res.cfg.stageNumber).padStart(2, "0")} ${res.cfg.id} (${res.cfg.title}) | Layers=${res.cfg.layers.length} | BotWin=${(res.winRate * 100).toFixed(1)}%\n`,
    );
  }

  const outDir = path.resolve(process.cwd(), "assets/levels");
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(
    path.join(outDir, "mon.json"),
    `${JSON.stringify(
      allLevels.filter((l) => l.chapter === 1),
      null,
      2,
    )}\n`,
  );
  fs.writeFileSync(
    path.join(outDir, "tue.json"),
    `${JSON.stringify(
      allLevels.filter((l) => l.chapter === 2),
      null,
      2,
    )}\n`,
  );
}

main();
