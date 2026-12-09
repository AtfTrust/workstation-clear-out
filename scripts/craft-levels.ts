import fs from "node:fs";
import path from "node:path";
import type { AsciiLevelConfig, DayId } from "../src/configs/types";
import { buildConstructiveLevel } from "../src/core/constructive-builder";
import { auditLevelDifficulty } from "../src/core/solver";

interface LevelTarget {
  readonly id: string;
  readonly index: number;
  readonly day: DayId;
  readonly clock: string;
  readonly title: string;
  readonly cols: number;
  readonly rows: number;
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
    id: "mon-1100",
    index: 2,
    day: "mon",
    clock: "11:00",
    title: "别塞满",
    cols: 4,
    rows: 4,
    triplets: 4,
    typeCount: 4,
    obstacles: [],
    stickyCount: 0,
    interleaveWidth: 1,
    chainBias: 0.45,
    targetWin: 0.94,
  },
  {
    id: "mon-1200",
    index: 3,
    day: "mon",
    clock: "12:00",
    title: "午饭",
    cols: 4,
    rows: 4,
    triplets: 5,
    typeCount: 5,
    obstacles: [],
    stickyCount: 0,
    interleaveWidth: 2,
    chainBias: 0.5,
    targetWin: 0.87,
  },
  {
    id: "mon-1300",
    index: 4,
    day: "mon",
    clock: "13:00",
    title: "困意",
    cols: 4,
    rows: 5,
    triplets: 6,
    typeCount: 6,
    obstacles: [],
    stickyCount: 0,
    interleaveWidth: 2,
    chainBias: 0.58,
    targetWin: 0.8,
  },
  {
    id: "mon-1400",
    index: 5,
    day: "mon",
    clock: "14:00",
    title: "周会",
    cols: 5,
    rows: 5,
    triplets: 7,
    typeCount: 6,
    obstacles: ["#"],
    stickyCount: 0,
    interleaveWidth: 2,
    chainBias: 0.65,
    targetWin: 0.73,
  },
  {
    id: "mon-1500",
    index: 6,
    day: "mon",
    clock: "15:00",
    title: "改稿",
    cols: 5,
    rows: 5,
    triplets: 7,
    typeCount: 7,
    obstacles: ["#"],
    stickyCount: 0,
    interleaveWidth: 2,
    chainBias: 0.72,
    targetWin: 0.66,
  },
  {
    id: "mon-1600",
    index: 7,
    day: "mon",
    clock: "16:00",
    title: "催单",
    cols: 5,
    rows: 6,
    triplets: 8,
    typeCount: 7,
    obstacles: ["#", "@"],
    stickyCount: 0,
    interleaveWidth: 3,
    chainBias: 0.75,
    targetWin: 0.59,
  },
  {
    id: "mon-1700",
    index: 8,
    day: "mon",
    clock: "17:00",
    title: "收尾",
    cols: 5,
    rows: 6,
    triplets: 8,
    typeCount: 8,
    obstacles: ["#", "@"],
    stickyCount: 0,
    interleaveWidth: 3,
    chainBias: 0.8,
    targetWin: 0.52,
  },
  {
    id: "tue-0900",
    index: 9,
    day: "tue",
    clock: "09:00",
    title: "便签",
    cols: 5,
    rows: 6,
    triplets: 8,
    typeCount: 8,
    obstacles: ["@"],
    stickyCount: 3,
    interleaveWidth: 3,
    chainBias: 0.82,
    targetWin: 0.46,
  },
  {
    id: "tue-1000",
    index: 10,
    day: "tue",
    clock: "10:00",
    title: "待办",
    cols: 5,
    rows: 6,
    triplets: 9,
    typeCount: 8,
    obstacles: ["#"],
    stickyCount: 4,
    interleaveWidth: 3,
    chainBias: 0.85,
    targetWin: 0.4,
  },
  {
    id: "tue-1100",
    index: 11,
    day: "tue",
    clock: "11:00",
    title: "对齐",
    cols: 5,
    rows: 6,
    triplets: 9,
    typeCount: 9,
    obstacles: ["#"],
    stickyCount: 5,
    interleaveWidth: 3,
    chainBias: 0.88,
    targetWin: 0.34,
  },
  {
    id: "tue-1200",
    index: 12,
    day: "tue",
    clock: "12:00",
    title: "午休猫",
    cols: 5,
    rows: 6,
    triplets: 9,
    typeCount: 9,
    obstacles: ["Z2"],
    stickyCount: 4,
    interleaveWidth: 3,
    chainBias: 0.9,
    targetWin: 0.29,
  },
  {
    id: "tue-1300",
    index: 13,
    day: "tue",
    clock: "13:00",
    title: "犯困",
    cols: 5,
    rows: 6,
    triplets: 9,
    typeCount: 10,
    obstacles: ["Z3"],
    stickyCount: 5,
    interleaveWidth: 3,
    chainBias: 0.92,
    targetWin: 0.24,
  },
  {
    id: "tue-1400",
    index: 14,
    day: "tue",
    clock: "14:00",
    title: "加急",
    cols: 5,
    rows: 7,
    triplets: 10,
    typeCount: 10,
    obstacles: ["#", "Z3"],
    stickyCount: 5,
    interleaveWidth: 3,
    chainBias: 0.94,
    targetWin: 0.19,
  },
  {
    id: "tue-1500",
    index: 15,
    day: "tue",
    clock: "15:00",
    title: "联调",
    cols: 5,
    rows: 7,
    triplets: 10,
    typeCount: 11,
    obstacles: ["#", "Z3"],
    stickyCount: 6,
    interleaveWidth: 3,
    chainBias: 0.95,
    targetWin: 0.15,
  },
  {
    id: "tue-1600",
    index: 16,
    day: "tue",
    clock: "16:00",
    title: "压测",
    cols: 5,
    rows: 7,
    triplets: 11,
    typeCount: 11,
    obstacles: ["Z4"],
    stickyCount: 7,
    interleaveWidth: 3,
    chainBias: 0.96,
    targetWin: 0.1,
  },
  {
    id: "tue-1700",
    index: 17,
    day: "tue",
    clock: "17:00",
    title: "准点下班",
    cols: 5,
    rows: 7,
    triplets: 11,
    typeCount: 12,
    obstacles: ["#", "Z4"],
    stickyCount: 8,
    interleaveWidth: 3,
    chainBias: 0.98,
    targetWin: 0.06,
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
  if (targetId === "mon-1100") return { ...withBand, tutorialMode: "tray_pressure" };
  if (targetId === "mon-1200") return { ...withBand, tutorialMode: "undo_intro" };
  return withBand;
}

function trySingleCraftAttempt(
  target: LevelTarget,
  attempt: number,
  prevWinRate: number,
): { readonly cfg: AsciiLevelConfig; readonly winRate: number } | null {
  const interleave =
    attempt % 3 === 0 ? Math.min(3, target.interleaveWidth + 1) : target.interleaveWidth;
  const raw = buildConstructiveLevel({
    id: target.id,
    index: target.index,
    day: target.day,
    clock: target.clock,
    title: target.title,
    adProtected: target.index <= 3,
    cols: target.cols,
    rows: target.rows,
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

  for (let attempt = 1; attempt <= 220; attempt += 1) {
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
  const mon0900: AsciiLevelConfig = {
    id: "mon-0900",
    index: 0,
    day: "mon",
    clock: "09:00",
    title: "打卡",
    adProtected: true,
    tutorialMode: "first_match",
    cols: 3,
    rows: 3,
    layout: [". . .", "Av Av Av", ". . ."],
    legend: { A: "coffee_cup" },
    difficultyBand: { minBotWinRate: 0.99, maxBotWinRate: 1.0 },
  };

  const mon1000: AsciiLevelConfig = {
    id: "mon-1000",
    index: 1,
    day: "mon",
    clock: "10:00",
    title: "挡路",
    adProtected: true,
    tutorialMode: "blocker_lesson",
    cols: 4,
    rows: 3,
    layout: ["Av . . Bv", ". A> Bv .", ". Bv A< ."],
    legend: { A: "coffee_cup", B: "wireless_mouse" },
    difficultyBand: { minBotWinRate: 0.98, maxBotWinRate: 1.0 },
  };

  const allLevels: AsciiLevelConfig[] = [mon0900, mon1000];
  let prevWinRate = 1.0;

  for (const target of TARGETS) {
    const res = findCraftedLevel(target, prevWinRate);
    prevWinRate = res.winRate;
    allLevels.push(res.cfg);
    process.stdout.write(
      `[craft] #${String(res.cfg.index + 1).padStart(2, "0")} ${res.cfg.id} (${res.cfg.title}) | BotWin=${(res.winRate * 100).toFixed(1)}%\n`,
    );
  }

  const outDir = path.resolve(process.cwd(), "assets/levels");
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(
    path.join(outDir, "mon.json"),
    `${JSON.stringify(
      allLevels.filter((l) => l.day === "mon"),
      null,
      2,
    )}\n`,
  );
  fs.writeFileSync(
    path.join(outDir, "tue.json"),
    `${JSON.stringify(
      allLevels.filter((l) => l.day === "tue"),
      null,
      2,
    )}\n`,
  );
}

main();
