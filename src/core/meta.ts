import {
  type AsciiLevelConfig,
  type ChapterId,
  type ItemId,
  type ItemSuiteId,
  PROP_PRICES,
  type PlacedTrinket,
  type PropInventory,
  type PropKind,
  type SaveV2,
  type TrinketConfig,
  type WorkstationTier,
} from "../configs/types";
import { SeededPRNG } from "./prng/seeded-prng";

export const CHAPTER_TITLES: Readonly<Record<ChapterId, string>> = {
  0: "每日悬赏",
  1: "主题一 · 实习隔间",
  2: "主题二 · 忙乱项目组",
  3: "主题三 · 茶水摸鱼角",
  4: "主题四 · 月底冲刺夜",
  5: "主题五 · 景观办公室",
};

export const SUITE_LABELS: Readonly<Record<ItemSuiteId, string>> = {
  tea_break: "早八续命组",
  paperwork: "案头公文组",
  digital_gear: "数码装备组",
  cozy_slack: "摸鱼治愈组",
};

export const SUITE_CHEER_LINES: Readonly<Record<ItemSuiteId, string>> = {
  tea_break: "下午茶凑齐！精神百倍",
  paperwork: "公文办妥盖章！效率翻倍",
  digital_gear: "装备火力全开！手速拉满",
  cozy_slack: "摸鱼回血成功！干劲十足",
};

export interface WorkstationTierSpec {
  readonly tier: WorkstationTier;
  readonly title: string;
  readonly cost: number;
  readonly bonusProps: PropInventory;
}

export const WORKSTATION_TIERS: Readonly<Record<WorkstationTier, WorkstationTierSpec>> = {
  1: {
    tier: 1,
    title: "折叠实习桌",
    cost: 0,
    bonusProps: { undo: 0, shuffle: 0, magnet: 0, expand: 0 },
  },
  2: {
    tier: 2,
    title: "暖光原木桌",
    cost: 450,
    bonusProps: { undo: 1, shuffle: 1, magnet: 0, expand: 0 },
  },
  3: {
    tier: 3,
    title: "双屏工学舱",
    cost: 950,
    bonusProps: { undo: 1, shuffle: 1, magnet: 1, expand: 0 },
  },
  4: {
    tier: 4,
    title: "落地窗总监台",
    cost: 1680,
    bonusProps: { undo: 1, shuffle: 1, magnet: 1, expand: 1 },
  },
};

export interface WorkClockStatus {
  readonly clockText: string;
  readonly phase: "calm" | "rush" | "overtime";
  readonly remainingSec: number;
  readonly overtimeSec: number;
  readonly onTimeBonusCoins: number;
}

export interface StageProgressInfo {
  readonly stageNumber: number;
  readonly totalStages: number;
  readonly chapter: ChapterId;
  readonly chapterTitle: string;
  readonly stageTitle: string;
  readonly isBoss: boolean;
  readonly completedCount: number;
  readonly allCampaignFinished: boolean;
}

export interface VictorySettlement {
  readonly nextSave: SaveV2;
  readonly triggeredClockOut: boolean;
  readonly starsEarned: 1 | 2 | 3;
  readonly baseSalary: number;
  readonly onTimeBonus: number;
  readonly totalCoinsAwarded: number;
  readonly bossGiftGranted: boolean;
}

export function getChapterTitle(chapter: ChapterId): string {
  return CHAPTER_TITLES[chapter] ?? CHAPTER_TITLES[1];
}

export function computeWorkClockStatus(elapsedMs: number, parTimeSec = 120): WorkClockStatus {
  const safePar = Math.max(30, parTimeSec);
  const elapsedSec = Math.max(0, elapsedMs / 1000);

  if (elapsedSec <= safePar) {
    const ratio = elapsedSec / safePar;
    const mins = Math.min(59, Math.floor(ratio * 60));
    const rem = Math.ceil(safePar - elapsedSec);
    const phase = rem <= 25 ? "rush" : "calm";
    const onTimeBonusCoins = 60 + Math.round((1 - ratio) * 60);
    return {
      clockText: `17:${String(mins).padStart(2, "0")}`,
      phase,
      remainingSec: rem,
      overtimeSec: 0,
      onTimeBonusCoins,
    };
  }

  const over = Math.ceil(elapsedSec - safePar);
  const extraMins = Math.min(119, Math.max(1, Math.ceil(over / 4)));
  const hour = 18 + Math.floor(extraMins / 60);
  const min = extraMins % 60;
  return {
    clockText: `${String(hour).padStart(2, "0")}:${String(min).padStart(2, "0")}`,
    phase: "overtime",
    remainingSec: 0,
    overtimeSec: over,
    onTimeBonusCoins: Math.max(0, 35 - Math.floor(over / 2)),
  };
}

export function computeStageStars(elapsedMs: number, parTimeSec = 120, revivesUsed = 0): 1 | 2 | 3 {
  const safePar = Math.max(30, parTimeSec);
  const elapsedSec = elapsedMs / 1000;
  if (elapsedSec <= safePar && revivesUsed === 0) return 3;
  if (elapsedSec <= safePar * 1.38 && revivesUsed <= 1) return 2;
  return 1;
}

export function getStageProgressForIndex(
  levels: readonly AsciiLevelConfig[],
  targetIndex: number,
  unlockedIndex = targetIndex,
): StageProgressInfo {
  if (levels.length === 0) {
    return {
      stageNumber: 1,
      totalStages: 80,
      chapter: 1,
      chapterTitle: CHAPTER_TITLES[1],
      stageTitle: "早八热美式",
      isBoss: false,
      completedCount: 0,
      allCampaignFinished: false,
    };
  }
  const clamped = Math.max(0, Math.min(levels.length - 1, targetIndex));
  const current = levels[clamped] ?? levels[0];
  const chapter = current?.chapter ?? 1;

  return {
    stageNumber: current?.stageNumber ?? clamped + 1,
    totalStages: levels.length,
    chapter,
    chapterTitle: getChapterTitle(chapter),
    stageTitle: current?.title ?? "工位三消",
    isBoss: current?.isBoss === true,
    completedCount: Math.min(levels.length, Math.max(0, unlockedIndex)),
    allCampaignFinished: unlockedIndex >= levels.length,
  };
}

export function consumePropFromSave(
  save: SaveV2,
  prop: PropKind,
): { readonly ok: boolean; readonly nextSave: SaveV2 } {
  const cur = save.inventory[prop];
  if (cur <= 0) return { ok: false, nextSave: save };
  return {
    ok: true,
    nextSave: {
      ...save,
      inventory: { ...save.inventory, [prop]: cur - 1 },
    },
  };
}

export function grantPropToSave(save: SaveV2, prop: PropKind, amount = 1): SaveV2 {
  return {
    ...save,
    inventory: {
      ...save.inventory,
      [prop]: Math.max(0, save.inventory[prop] + amount),
    },
  };
}

export function purchasePropWithCoins(
  save: SaveV2,
  prop: PropKind,
): { readonly ok: boolean; readonly nextSave: SaveV2; readonly price: number } {
  const price = PROP_PRICES[prop];
  if (save.coins < price) {
    return { ok: false, nextSave: save, price };
  }
  return {
    ok: true,
    price,
    nextSave: {
      ...save,
      coins: save.coins - price,
      inventory: { ...save.inventory, [prop]: save.inventory[prop] + 1 },
    },
  };
}

export function upgradeWorkstationInSave(save: SaveV2): {
  readonly ok: boolean;
  readonly nextSave: SaveV2;
  readonly nextTier: WorkstationTier;
  readonly cost: number;
} {
  if (save.workstationTier >= 4) {
    return { ok: false, nextSave: save, nextTier: 4, cost: 0 };
  }
  const nextTier = (save.workstationTier + 1) as WorkstationTier;
  const spec = WORKSTATION_TIERS[nextTier];
  if (save.coins < spec.cost) {
    return { ok: false, nextSave: save, nextTier, cost: spec.cost };
  }
  return {
    ok: true,
    nextTier,
    cost: spec.cost,
    nextSave: {
      ...save,
      coins: save.coins - spec.cost,
      workstationTier: nextTier,
      inventory: {
        undo: save.inventory.undo + spec.bonusProps.undo,
        shuffle: save.inventory.shuffle + spec.bonusProps.shuffle,
        magnet: save.inventory.magnet + spec.bonusProps.magnet,
        expand: save.inventory.expand + spec.bonusProps.expand,
      },
    },
  };
}

export function rollTrinketChoices(
  allTrinkets: readonly TrinketConfig[],
  alreadyOwned: readonly PlacedTrinket[],
  seedSalt: number,
): readonly ItemId[] {
  const ownedIds = new Set(alreadyOwned.map((entry) => entry.id));
  const available = allTrinkets.filter((t) => !ownedIds.has(t.id));
  if (available.length === 0) return [];
  const prng = new SeededPRNG((seedSalt * 2654435761 + 1013904223) >>> 0);
  return prng
    .shuffle(available)
    .slice(0, 3)
    .map((t) => t.id);
}

function shouldAwardTrinketAtStage(stageNumber: number, isBoss: boolean): boolean {
  if (stageNumber <= 0) return false;
  return isBoss || stageNumber % 3 === 0;
}

function addBossPromotionGift(inv: PropInventory, grantBossGift: boolean): PropInventory {
  if (!grantBossGift) return inv;
  return {
    undo: inv.undo + 1,
    shuffle: inv.shuffle + 1,
    magnet: inv.magnet + 1,
    expand: inv.expand,
  };
}

function settleDailyVictory(
  save: SaveV2,
  dailyDate: string,
  stepsUsed: number,
  stars: 1 | 2 | 3,
  onTimeBonusCoins: number,
  sessionCoins: number,
): VictorySettlement {
  const prevBest = save.dailyBestStepsByDate[dailyDate];
  const firstToday = prevBest === undefined;
  const best = firstToday ? stepsUsed : Math.min(prevBest, stepsUsed);
  const baseSalary = firstToday ? 160 : 50;
  const totalCoins = baseSalary + onTimeBonusCoins + sessionCoins;
  return {
    nextSave: {
      ...save,
      coins: save.coins + totalCoins,
      inventory: firstToday
        ? { ...save.inventory, magnet: save.inventory.magnet + 1 }
        : save.inventory,
      dailyBestStepsByDate: { ...save.dailyBestStepsByDate, [dailyDate]: best },
      activeSession: null,
    },
    triggeredClockOut: false,
    starsEarned: stars,
    baseSalary,
    onTimeBonus: onTimeBonusCoins,
    totalCoinsAwarded: totalCoins,
    bossGiftGranted: firstToday,
  };
}

function computeCampaignSalary(
  wasDone: boolean,
  isBoss: boolean,
  rawOnTimeCoins: number,
  sessionCoins: number,
): { readonly baseSalary: number; readonly onTimeBonus: number; readonly totalCoins: number } {
  const baseSalary = wasDone ? 35 : isBoss ? 220 : 95;
  const onTimeBonus = wasDone ? Math.round(rawOnTimeCoins * 0.4) : rawOnTimeCoins;
  return { baseSalary, onTimeBonus, totalCoins: baseSalary + onTimeBonus + sessionCoins };
}

export function applyLevelVictoryToSave(
  save: SaveV2,
  clearedLevel: AsciiLevelConfig,
  allCampaignLevels: readonly AsciiLevelConfig[],
  allTrinkets: readonly TrinketConfig[],
  dailyDate: string | null,
  stepsUsed: number,
  elapsedMs = 60_000,
  sessionCoins = 0,
  revivesUsed = 0,
): VictorySettlement {
  const parSec = clearedLevel.parTimeSec ?? 120;
  const clock = computeWorkClockStatus(elapsedMs, parSec);
  const stars = computeStageStars(elapsedMs, parSec, revivesUsed);

  if (dailyDate !== null) {
    return settleDailyVictory(
      save,
      dailyDate,
      stepsUsed,
      stars,
      clock.onTimeBonusCoins,
      sessionCoins,
    );
  }

  const wasDone = save.completedLevelIds.includes(clearedLevel.id);
  const completedSet = new Set([...save.completedLevelIds, clearedLevel.id]);
  const prevStar = save.bestStarsByLevel[clearedLevel.id] ?? 1;
  const bestStar = (wasDone ? Math.max(prevStar, stars) : stars) as 1 | 2 | 3;

  const isBoss = clearedLevel.isBoss === true;
  const { baseSalary, onTimeBonus, totalCoins } = computeCampaignSalary(
    wasDone,
    isBoss,
    clock.onTimeBonusCoins,
    sessionCoins,
  );

  const nextIndex = Math.max(
    save.unlockedLevelIndex,
    Math.min(allCampaignLevels.length, clearedLevel.index + 1),
  );
  const isMilestone = !wasDone && shouldAwardTrinketAtStage(clearedLevel.stageNumber, isBoss);
  const choices = isMilestone
    ? rollTrinketChoices(allTrinkets, save.placedTrinkets, clearedLevel.index + 7)
    : save.pendingTrinketChoices;
  const bossGiftGranted = !wasDone && isBoss;

  return {
    nextSave: {
      ...save,
      unlockedLevelIndex: nextIndex,
      completedLevelIds: [...completedSet],
      bestStarsByLevel: { ...save.bestStarsByLevel, [clearedLevel.id]: bestStar },
      coins: save.coins + totalCoins,
      inventory: addBossPromotionGift(save.inventory, bossGiftGranted),
      tutorialCompleted: save.tutorialCompleted || nextIndex >= 3,
      pendingTrinketChoices: choices,
      activeSession: null,
    },
    triggeredClockOut: isMilestone && choices.length > 0,
    starsEarned: stars,
    baseSalary,
    onTimeBonus,
    totalCoinsAwarded: totalCoins,
    bossGiftGranted,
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
  const clampedY = Math.max(0.54, Math.min(0.79, Math.round(yRatio * 1000) / 1000));

  return {
    ...save,
    placedTrinkets: save.placedTrinkets.map((entry) =>
      entry.id === trinketId ? { ...entry, xRatio: clampedX, yRatio: clampedY } : entry,
    ),
  };
}
