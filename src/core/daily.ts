import type { AsciiLevelConfig } from "../configs/types";
import { buildConstructiveLevel } from "./constructive-builder";
import { solveLevel } from "./solver";

export interface DailyDeskBundle {
  readonly isoDate: string;
  readonly config: AsciiLevelConfig;
  readonly optimalSteps: number;
}

export function hashIsoDateSeed(isoDate: string): number {
  let hash = 2166136261;
  for (let i = 0; i < isoDate.length; i += 1) {
    hash ^= isoDate.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function generateDailyDesk(isoDate: string): DailyDeskBundle {
  const baseSeed = hashIsoDateSeed(isoDate);
  const shapes = ["keyboard", "twin_towers", "courtyard", "cat_face"] as const;
  const shape = shapes[baseSeed % shapes.length] ?? "keyboard";

  for (let attempt = 0; attempt < 24; attempt += 1) {
    const candidate = buildConstructiveLevel({
      id: `daily-${isoDate}`,
      index: -1,
      chapter: 0,
      stageNumber: 0,
      title: "每日悬赏",
      adProtected: false,
      parTimeSec: 155,
      shapeMask: shape,
      cols: 6,
      rows: 6,
      layerCount: 4,
      triplets: 24,
      typeCount: 14,
      obstacles: ["Z3"],
      stickyCount: 5,
      folderCount: 2,
      urgentCount: 2,
      interleaveWidth: 4,
      chainDepthBias: 0.88,
      seed: (baseSeed + attempt * 7919) >>> 0,
    });
    if (candidate && solveLevel(candidate).solvable) {
      return { isoDate, config: candidate, optimalSteps: 72 };
    }
  }

  const fallback: AsciiLevelConfig = {
    id: `daily-${isoDate}`,
    index: -1,
    chapter: 0,
    stageNumber: 0,
    title: "每日悬赏",
    adProtected: false,
    parTimeSec: 120,
    cols: 4,
    rows: 4,
    layers: [
      ["A B C D", "B C D A", "C D A B", "D A B C"],
      ["A B C", "D A B", "C D ."],
    ],
    legend: {
      A: "coffee_cup",
      B: "urgent_contract",
      C: "red_stamp",
      D: "boba_tea",
    },
    difficultyBand: { minBotWinRate: 0.1, maxBotWinRate: 0.9 },
  };
  return { isoDate, config: fallback, optimalSteps: 24 };
}
