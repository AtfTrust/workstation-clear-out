import type { AsciiLevelConfig, ShapeMaskId } from "../configs/types";
import { buildConstructiveLevel } from "./constructive-builder";
import { solveLevel } from "./solver";

export interface DailyDeskBundle {
  readonly isoDate: string;
  readonly config: AsciiLevelConfig;
  readonly optimalSteps: number;
}

const DAILY_SHAPES: readonly ShapeMaskId[] = [
  "teacup",
  "bento_grid",
  "twin_counters",
  "courtyard",
  "duck_face",
];

export function hashIsoDateSeed(isoDate: string): number {
  let hash = 2166136261;
  for (let i = 0; i < isoDate.length; i += 1) {
    hash ^= isoDate.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function buildFallbackDailyConfig(isoDate: string): AsciiLevelConfig {
  return {
    id: `daily-${isoDate}`,
    index: -1,
    chapter: 0,
    stageNumber: 0,
    title: "每日特调",
    adProtected: false,
    cols: 4,
    rows: 4,
    layers: [
      ["A B C D", "B C D A", "C D A B", "D A B C"],
      ["A B C", "D A B", "C D ."],
    ],
    legend: {
      A: "cloud_milktea",
      B: "warm_bento",
      C: "gulu_water",
      D: "star_cake",
    },
    difficultyBand: { minBotWinRate: 0.1, maxBotWinRate: 0.9 },
  };
}

export function generateDailyDesk(isoDate: string): DailyDeskBundle {
  const baseSeed = hashIsoDateSeed(isoDate);
  const shape = DAILY_SHAPES[baseSeed % DAILY_SHAPES.length] ?? "teacup";

  for (let attempt = 0; attempt < 24; attempt += 1) {
    const candidate = buildConstructiveLevel({
      id: `daily-${isoDate}`,
      index: -1,
      chapter: 0,
      stageNumber: 0,
      title: "每日特调",
      adProtected: false,
      shapeMask: shape,
      cols: 6,
      rows: 5,
      layerCount: 4,
      triplets: 24,
      sideStackCount: 4,
      typeCount: 12,
      obstacles: ["Z3"],
      stickyCount: 5,
      folderCount: 2,
      interleaveWidth: 4,
      chainDepthBias: 0.88,
      seed: (baseSeed + attempt * 7919) >>> 0,
    });
    if (candidate && solveLevel(candidate).solvable) {
      return { isoDate, config: candidate, optimalSteps: 72 };
    }
  }

  return { isoDate, config: buildFallbackDailyConfig(isoDate), optimalSteps: 24 };
}
