import type { AsciiLevelConfig } from "../configs/types";
import { buildConstructiveLevel } from "./constructive-builder";

function hashDateSeed(isoDate: string): number {
  let hash = 2166136261;
  for (let i = 0; i < isoDate.length; i += 1) {
    hash ^= isoDate.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function generateDailyDesk(isoDate: string): {
  readonly config: AsciiLevelConfig;
  readonly optimalSteps: number;
} {
  const baseSeed = hashDateSeed(isoDate);

  for (let attempt = 0; attempt < 24; attempt += 1) {
    const built = buildConstructiveLevel({
      id: `daily-${isoDate}`,
      index: -1,
      chapter: 0,
      stageNumber: 0,
      title: "每日挑战",
      adProtected: false,
      cols: 5,
      rows: 6,
      layerCount: 4,
      triplets: 18,
      typeCount: 10,
      obstacles: ["Z3"],
      stickyCount: 6,
      interleaveWidth: 4,
      mixRatio: 0.65,
      chainDepthBias: 0.85,
      seed: (baseSeed + attempt * 7919) >>> 0,
    });
    if (built) {
      return { config: built, optimalSteps: 54 };
    }
  }

  throw new Error(`Unable to construct daily desk for ${isoDate}`);
}
