import type {
  AsciiLevelConfig,
  ItemId,
  PlacedTrinket,
  SaveV2,
  TrinketConfig,
} from "../configs/types";
import { SeededPRNG } from "./prng/seeded-prng";

export interface ClockDisplayInfo {
  readonly dayLabel: string;
  readonly clockText: string;
  readonly completedToday: number;
  readonly totalToday: number;
  readonly allCampaignFinished: boolean;
}

export function getClockDisplayForIndex(
  levels: readonly AsciiLevelConfig[],
  unlockedIndex: number,
): ClockDisplayInfo {
  if (levels.length === 0) {
    return {
      dayLabel: "周一",
      clockText: "09:00",
      completedToday: 0,
      totalToday: 9,
      allCampaignFinished: false,
    };
  }
  if (unlockedIndex >= levels.length) {
    return {
      dayLabel: "周二",
      clockText: "18:00",
      completedToday: 9,
      totalToday: 9,
      allCampaignFinished: true,
    };
  }
  const current = levels[Math.max(0, unlockedIndex)] ?? levels[0];
  const day = current?.day ?? "mon";
  const dayLabel = day === "tue" ? "周二" : "周一";
  const sameDayLevels = levels.filter((lvl) => lvl.day === day);
  const posInDay = sameDayLevels.findIndex((lvl) => lvl.id === current?.id);

  return {
    dayLabel,
    clockText: current?.clock ?? "09:00",
    completedToday: Math.max(0, posInDay),
    totalToday: sameDayLevels.length,
    allCampaignFinished: false,
  };
}

export function rollTrinketChoices(
  allTrinkets: readonly TrinketConfig[],
  alreadyOwned: readonly PlacedTrinket[],
  seedSalt: number,
): readonly ItemId[] {
  const ownedIds = new Set(alreadyOwned.map((entry) => entry.id));
  const available = allTrinkets.filter((t) => !ownedIds.has(t.id));
  if (available.length === 0) {
    return [];
  }
  const prng = new SeededPRNG((seedSalt * 2654435761 + 1013904223) >>> 0);
  return prng
    .shuffle(available)
    .slice(0, 3)
    .map((t) => t.id);
}

export function applyLevelVictoryToSave(
  save: SaveV2,
  clearedLevel: AsciiLevelConfig,
  allCampaignLevels: readonly AsciiLevelConfig[],
  allTrinkets: readonly TrinketConfig[],
  dailyDate: string | null,
  stepsUsed: number,
): {
  readonly nextSave: SaveV2;
  readonly triggeredClockOut: boolean;
} {
  if (dailyDate !== null) {
    const prevBest = save.dailyBestStepsByDate[dailyDate];
    const best = prevBest === undefined ? stepsUsed : Math.min(prevBest, stepsUsed);
    return {
      nextSave: {
        ...save,
        dailyBestStepsByDate: {
          ...save.dailyBestStepsByDate,
          [dailyDate]: best,
        },
        activeSession: null,
      },
      triggeredClockOut: false,
    };
  }

  const completedSet = new Set(save.completedLevelIds);
  completedSet.add(clearedLevel.id);

  const nextIndex = Math.max(
    save.unlockedLevelIndex,
    Math.min(allCampaignLevels.length, clearedLevel.index + 1),
  );
  const tutorialDone = save.tutorialCompleted || clearedLevel.clock === "12:00" || nextIndex >= 4;
  const isEndOfDay = clearedLevel.clock === "17:00";

  const choices = isEndOfDay
    ? rollTrinketChoices(
        allTrinkets,
        save.placedTrinkets,
        clearedLevel.index + save.placedTrinkets.length * 13 + 7,
      )
    : save.pendingTrinketChoices;

  return {
    nextSave: {
      ...save,
      unlockedLevelIndex: nextIndex,
      completedLevelIds: [...completedSet],
      tutorialCompleted: tutorialDone,
      pendingTrinketChoices: choices,
      activeSession: null,
    },
    triggeredClockOut: isEndOfDay,
  };
}

export function claimTrinketChoice(
  save: SaveV2,
  chosenId: ItemId,
  allTrinkets: readonly TrinketConfig[],
): SaveV2 {
  const cfg = allTrinkets.find((t) => t.id === chosenId);
  const alreadyHas = save.placedTrinkets.some((t) => t.id === chosenId);
  const nextPlaced: readonly PlacedTrinket[] = alreadyHas
    ? save.placedTrinkets
    : [
        ...save.placedTrinkets,
        {
          id: chosenId,
          xRatio: cfg?.defaultPos.xRatio ?? 0.5,
          yRatio: cfg?.defaultPos.yRatio ?? 0.68,
        },
      ];

  return {
    ...save,
    placedTrinkets: nextPlaced,
    pendingTrinketChoices: [],
  };
}

export function movePlacedTrinket(
  save: SaveV2,
  trinketId: ItemId,
  xRatio: number,
  yRatio: number,
): SaveV2 {
  const clampedX = Math.max(0.12, Math.min(0.88, Math.round(xRatio * 1000) / 1000));
  const clampedY = Math.max(0.54, Math.min(0.82, Math.round(yRatio * 1000) / 1000));

  return {
    ...save,
    placedTrinkets: save.placedTrinkets.map((entry) =>
      entry.id === trinketId ? { ...entry, xRatio: clampedX, yRatio: clampedY } : entry,
    ),
  };
}
