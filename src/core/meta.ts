import type {
  AsciiLevelConfig,
  ItemId,
  PlacedTrinket,
  SaveV2,
  TrinketConfig,
} from "../configs/types";
import { SeededPRNG } from "./prng/seeded-prng";

export interface StageProgressInfo {
  readonly stageNumber: number;
  readonly totalStages: number;
  readonly chapter: number;
  readonly stageTitle: string;
  readonly completedCount: number;
  readonly allCampaignFinished: boolean;
}

export function getStageProgressForIndex(
  levels: readonly AsciiLevelConfig[],
  targetIndex: number,
  unlockedIndex = targetIndex,
): StageProgressInfo {
  if (levels.length === 0) {
    return {
      stageNumber: 1,
      totalStages: 18,
      chapter: 1,
      stageTitle: "热身",
      completedCount: 0,
      allCampaignFinished: false,
    };
  }
  const finishedAll = unlockedIndex >= levels.length;
  const clamped = Math.max(0, Math.min(levels.length - 1, targetIndex));
  const current = levels[clamped] ?? levels[0];

  return {
    stageNumber: current?.stageNumber ?? clamped + 1,
    totalStages: levels.length,
    chapter: current?.chapter ?? 1,
    stageTitle: current?.title ?? "桌面三消",
    completedCount: Math.min(levels.length, Math.max(0, unlockedIndex)),
    allCampaignFinished: finishedAll,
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

  const wasAlreadyCompleted = save.completedLevelIds.includes(clearedLevel.id);
  const completedSet = new Set(save.completedLevelIds);
  completedSet.add(clearedLevel.id);

  const nextIndex = Math.max(
    save.unlockedLevelIndex,
    Math.min(allCampaignLevels.length, clearedLevel.index + 1),
  );
  const tutorialDone = save.tutorialCompleted || clearedLevel.stageNumber >= 4 || nextIndex >= 4;
  const isRewardMilestone =
    !wasAlreadyCompleted && clearedLevel.stageNumber > 0 && clearedLevel.stageNumber % 3 === 0;

  const choices = isRewardMilestone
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
    triggeredClockOut: isRewardMilestone && choices.length > 0,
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
