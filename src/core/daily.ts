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
      day: "daily",
      clock: isoDate.slice(5),
      title: "每日一桌",
      adProtected: false,
      cols: 5,
      rows: 6,
      triplets: 9,
      typeCount: 8,
      obstacles: ["#", "Z2"],
      stickyCount: 4,
      interleaveWidth: 3,
      chainDepthBias: 0.85,
      seed: (baseSeed + attempt * 7919) >>> 0,
    });
    if (built) {
      return { config: built, optimalSteps: 27 };
    }
  }

  throw new Error(`Unable to construct daily desk for ${isoDate}`);
}
