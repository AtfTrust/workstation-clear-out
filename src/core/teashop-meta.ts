import {
  type AsciiLevelConfig,
  type ChapterId,
  type DailyTaskId,
  type DailyTaskStateRecord,
  type DecorId,
  type FacilitiesCatalog,
  type FacilityConfig,
  type FacilityId,
  type FacilityProgress,
  type ItemId,
  type OfflineEarningsSnapshot,
  PROP_PRICES,
  PROP_SUGAR_GEM_PRICES,
  type PropInventory,
  type PropKind,
  type SaveV4,
  type SegmentCount,
} from "../configs/types";

export const CHAPTER_TITLES: Readonly<Record<ChapterId, string>> = {
  0: "每日特调",
  1: "云朵初开张",
  2: "暖暖便当季",
  3: "星星甜品屋",
  4: "午后小憩角",
  5: "满堂茶香浓",
};

export const MAX_IDLE_REVENUE_MINUTES = 180;
export const MIN_CLAIMABLE_REVENUE_COINS = 15;
export const MIN_OFFLINE_PROMPT_MINUTES = 3;
export const MIN_OFFLINE_PROMPT_MS = MIN_OFFLINE_PROMPT_MINUTES * 60_000;

export interface CheckInDayRewardSpec {
  readonly day: number;
  readonly coins: number;
  readonly sugarGems: number;
  readonly bonusProp: PropKind | null;
}

export const DAILY_CHECK_IN_REWARDS: readonly CheckInDayRewardSpec[] = [
  { day: 1, coins: 180, sugarGems: 5, bonusProp: null },
  { day: 2, coins: 220, sugarGems: 8, bonusProp: null },
  { day: 3, coins: 260, sugarGems: 10, bonusProp: "undo" },
  { day: 4, coins: 300, sugarGems: 10, bonusProp: "expandSlot" },
  { day: 5, coins: 350, sugarGems: 12, bonusProp: "shuffle" },
  { day: 6, coins: 420, sugarGems: 15, bonusProp: "eliminatePair" },
  { day: 7, coins: 600, sugarGems: 25, bonusProp: "moveOut" },
];

export interface DailyTaskSpec {
  readonly id: DailyTaskId;
  readonly title: string;
  readonly targetCount: number;
  readonly coins: number;
  readonly sugarGems: number;
}

export const DAILY_TASK_SPECS: Readonly<Record<DailyTaskId, DailyTaskSpec>> = {
  clear_1_stage: {
    id: "clear_1_stage",
    title: "通关一局",
    targetCount: 1,
    coins: 150,
    sugarGems: 6,
  },
  upgrade_2_segs: {
    id: "upgrade_2_segs",
    title: "升级货架",
    targetCount: 2,
    coins: 180,
    sugarGems: 8,
  },
  match_30_trios: {
    id: "match_30_trios",
    title: "消除甜点",
    targetCount: 30,
    coins: 220,
    sugarGems: 10,
  },
};

export interface FacilityUpgradeOutcome {
  readonly ok: boolean;
  readonly reason?: "MISSING_CONFIG" | "MAX_LEVEL" | "INSUFFICIENT_COINS";
  readonly cost: number;
  readonly nextSave: SaveV4;
  readonly leveledUp: boolean;
  readonly triggeredUnlockItemId: ItemId | null;
  readonly sugarGemsGranted: number;
}

export interface DecorActionOutcome {
  readonly ok: boolean;
  readonly action: "unlocked" | "equipped" | "unequipped" | "insufficient" | "missing";
  readonly nextSave: SaveV4;
}

export interface CheckInClaimOutcome {
  readonly ok: boolean;
  readonly dayNumber: number;
  readonly coinsGranted: number;
  readonly sugarGemsGranted: number;
  readonly propGranted: PropKind | null;
  readonly nextSave: SaveV4;
}

export interface TaskClaimOutcome {
  readonly ok: boolean;
  readonly coinsGranted: number;
  readonly sugarGemsGranted: number;
  readonly nextSave: SaveV4;
}

export interface ShopRevenueClaimOutcome {
  readonly ok: boolean;
  readonly coinsGranted: number;
  readonly nextSave: SaveV4;
}

export interface PurePropPaymentEvaluation {
  readonly mode: "FREE_PROTECTED" | "TICKET_READY" | "AD_REQUIRED";
  readonly ticketsRemaining: number;
}

export interface PurePropConsumeOutcome {
  readonly ok: boolean;
  readonly usedSource: "FREE_PROTECTED" | "TICKET" | "REWARDED_AD" | "REJECTED";
  readonly nextSave: SaveV4;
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

export interface StageVictoryInput {
  readonly clearedLevel: AsciiLevelConfig;
  readonly totalCampaignLevels?: number;
  readonly dailyDate?: string | null;
  readonly stepsUsed: number;
  readonly sessionCoins?: number;
  readonly revivesUsed?: number;
  readonly maxSlotOccupancy?: number;
  readonly catalog?: FacilitiesCatalog;
}

export interface StageVictorySettlement {
  readonly nextSave: SaveV4;
  readonly starsEarned: 1 | 2 | 3;
  readonly baseCoins: number;
  readonly starBonusCoins: number;
  readonly shopBonusCoins: number;
  readonly totalCoinsAwarded: number;
  readonly sugarGemsAwarded: number;
  readonly bossGiftGranted: boolean;
  readonly firstClear: boolean;
}

export function getChapterTitle(chapter: ChapterId): string {
  return CHAPTER_TITLES[chapter] ?? CHAPTER_TITLES[1];
}

export function formatCompactCurrency(amount: number): string {
  const safe = Math.max(0, Math.trunc(amount));
  if (safe < 1000) {
    return String(safe);
  }
  if (safe < 999_950) {
    const tenths = Math.round(safe / 100) / 10;
    return `${tenths}K`;
  }
  const millions = Math.round(safe / 100_000) / 10;
  return `${millions}M`;
}

export function countTotalUpgradedSegments(save: SaveV4): number {
  let total = 0;
  for (const prog of Object.values(save.facilities)) {
    total += Math.max(0, prog.level - 1) * 5 + prog.segmentsLit;
  }
  return total;
}

export function resolveDailyTaskState(save: SaveV4, todayIso: string): DailyTaskStateRecord {
  const persisted = save.dailyTaskState;
  if (persisted) {
    if (persisted.date === todayIso) {
      return persisted;
    }
    return { date: todayIso, stagesCleared: 0, segmentsUpgraded: 0, triosMatched: 0 };
  }

  const hasPriorClaims = Object.keys(save.taskClaimsByDate).length > 0;
  if (hasPriorClaims) {
    return { date: todayIso, stagesCleared: 0, segmentsUpgraded: 0, triosMatched: 0 };
  }

  return {
    date: todayIso,
    stagesCleared: save.completedLevelIds.length > 0 ? 1 : 0,
    segmentsUpgraded: countTotalUpgradedSegments(save),
    triosMatched: save.completedLevelIds.length * 10,
  };
}

export function recordDailyTaskDelta(
  save: SaveV4,
  todayIso: string,
  delta: {
    readonly stagesCleared?: number;
    readonly segmentsUpgraded?: number;
    readonly triosMatched?: number;
  },
): SaveV4 {
  if (!todayIso) return save;
  const cur = resolveDailyTaskState(save, todayIso);
  return {
    ...save,
    dailyTaskState: {
      date: todayIso,
      stagesCleared: cur.stagesCleared + Math.max(0, delta.stagesCleared ?? 0),
      segmentsUpgraded: cur.segmentsUpgraded + Math.max(0, delta.segmentsUpgraded ?? 0),
      triosMatched: cur.triosMatched + Math.max(0, delta.triosMatched ?? 0),
    },
  };
}

export function isDailyCheckInClaimable(save: SaveV4, todayIso: string): boolean {
  return Boolean(todayIso) && save.lastCheckInDate !== todayIso;
}

export function isAnyDailyTaskClaimable(save: SaveV4, todayIso: string): boolean {
  if (!todayIso) return false;
  const state = resolveDailyTaskState(save, todayIso);
  const claimedSet = new Set(save.taskClaimsByDate[todayIso] ?? []);
  const currentByTask: Readonly<Record<DailyTaskId, number>> = {
    clear_1_stage: state.stagesCleared,
    upgrade_2_segs: state.segmentsUpgraded,
    match_30_trios: state.triosMatched,
  };
  const ids: readonly DailyTaskId[] = ["clear_1_stage", "upgrade_2_segs", "match_30_trios"];
  for (const id of ids) {
    if (!claimedSet.has(id) && currentByTask[id] >= DAILY_TASK_SPECS[id].targetCount) {
      return true;
    }
  }
  return false;
}

export function computeShopCoinsPerMinute(save: SaveV4, catalog?: FacilitiesCatalog): number {
  let facilityRate = 0;
  if (catalog) {
    for (const cfg of catalog.facilities) {
      const prog = save.facilities[cfg.id];
      facilityRate += Math.max(0, prog.level - 1) * 3 + prog.segmentsLit * 0.5;
    }
  } else {
    facilityRate = Math.max(0, save.shopLevel - 1) * 3;
  }
  const menuRate = Math.max(0, save.unlockedItems.length - 6) * 1.5;
  const decorRate = save.equippedDecorIds.length * 1.5;
  return Math.max(6, Math.round(6 + facilityRate + menuRate + decorRate));
}

export function ensureShopRevenueAnchor(save: SaveV4, nowMs: number): SaveV4 {
  if (!Number.isFinite(nowMs) || nowMs <= 0) return save;
  if (save.lastRevenueClaimMs !== undefined && save.lastRevenueClaimMs > 0) {
    return save;
  }
  return {
    ...save,
    lastRevenueClaimMs: Math.trunc(nowMs),
    pendingShopCoins: save.pendingShopCoins ?? 0,
  };
}

export function computePendingShopRevenue(
  save: SaveV4,
  nowMs: number,
  catalog?: FacilitiesCatalog,
): number {
  const rate = computeShopCoinsPerMinute(save, catalog);
  const capCoins = rate * MAX_IDLE_REVENUE_MINUTES;
  const stored = Math.max(0, save.pendingShopCoins ?? 0);
  const anchor = save.lastRevenueClaimMs;
  if (anchor === undefined || anchor <= 0 || !Number.isFinite(nowMs) || nowMs <= anchor) {
    return Math.min(capCoins, stored);
  }
  const elapsedMinutes = Math.min(MAX_IDLE_REVENUE_MINUTES, (nowMs - anchor) / 60_000);
  const accrued = Math.floor(elapsedMinutes * rate);
  return Math.min(capCoins, stored + accrued);
}

export function claimShopPassiveRevenue(
  save: SaveV4,
  nowMs: number,
  catalog?: FacilitiesCatalog,
): ShopRevenueClaimOutcome {
  const pending = computePendingShopRevenue(save, nowMs, catalog);
  if (pending < MIN_CLAIMABLE_REVENUE_COINS) {
    return { ok: false, coinsGranted: 0, nextSave: save };
  }
  const safeNow = Number.isFinite(nowMs) && nowMs > 0 ? Math.trunc(nowMs) : Date.now();
  return {
    ok: true,
    coinsGranted: pending,
    nextSave: {
      ...save,
      coins: save.coins + pending,
      lastRevenueClaimMs: safeNow,
      pendingShopCoins: 0,
    },
  };
}

export function evaluateLoginOfflineEarnings(
  save: SaveV4,
  loginNowMs: number,
  catalog?: FacilitiesCatalog,
): OfflineEarningsSnapshot | null {
  const anchor = save.lastRevenueClaimMs;
  if (
    anchor === undefined ||
    anchor <= 0 ||
    !Number.isFinite(loginNowMs) ||
    loginNowMs - anchor < MIN_OFFLINE_PROMPT_MS
  ) {
    return null;
  }

  const safeLoginMs = Math.trunc(loginNowMs);
  const rawMinutes = (safeLoginMs - anchor) / 60_000;
  const effectiveMinutes = Math.min(MAX_IDLE_REVENUE_MINUTES, rawMinutes);
  const rate = computeShopCoinsPerMinute(save, catalog);
  const capCoins = rate * MAX_IDLE_REVENUE_MINUTES;
  const stored = Math.max(0, save.pendingShopCoins ?? 0);
  const baseCoins = Math.min(capCoins, stored + Math.floor(effectiveMinutes * rate));

  if (baseCoins < MIN_CLAIMABLE_REVENUE_COINS) {
    return null;
  }

  return {
    anchorMs: anchor,
    snapshotUntilMs: safeLoginMs,
    elapsedMinutes: Math.floor(rawMinutes),
    effectiveMinutes: Math.floor(effectiveMinutes),
    capped: rawMinutes >= MAX_IDLE_REVENUE_MINUTES,
    coinsPerMinute: rate,
    baseCoins,
    doubleAdCoins: baseCoins * 2,
  };
}

export function settleLoginOfflineEarnings(
  save: SaveV4,
  snapshot: OfflineEarningsSnapshot,
  claimNowMs: number,
  multiplier: 1 | 2 = 1,
): ShopRevenueClaimOutcome {
  if (
    snapshot.baseCoins < MIN_CLAIMABLE_REVENUE_COINS ||
    save.lastRevenueClaimMs === undefined ||
    save.lastRevenueClaimMs !== snapshot.anchorMs
  ) {
    return { ok: false, coinsGranted: 0, nextSave: save };
  }

  const safeClaimMs =
    Number.isFinite(claimNowMs) && claimNowMs > snapshot.snapshotUntilMs
      ? Math.trunc(claimNowMs)
      : snapshot.snapshotUntilMs;
  const granted = multiplier === 2 ? snapshot.doubleAdCoins : snapshot.baseCoins;

  return {
    ok: true,
    coinsGranted: granted,
    nextSave: {
      ...save,
      coins: save.coins + granted,
      lastRevenueClaimMs: safeClaimMs,
      pendingShopCoins: 0,
    },
  };
}

export function touchSaveActiveTimestamp(save: SaveV4, activeNowMs: number): SaveV4 {
  if (!Number.isFinite(activeNowMs) || activeNowMs <= 0) return save;
  const safeNow = Math.trunc(activeNowMs);
  const currentAnchor = save.lastRevenueClaimMs ?? 0;
  if (safeNow <= currentAnchor) {
    return save;
  }
  return {
    ...save,
    lastRevenueClaimMs: safeNow,
  };
}

export function evaluatePurePropPayment(
  save: SaveV4,
  prop: PropKind,
  adProtected: boolean,
): PurePropPaymentEvaluation {
  const tickets = Math.max(0, save.inventory[prop]);
  if (adProtected) {
    return { mode: "FREE_PROTECTED", ticketsRemaining: tickets };
  }
  if (tickets > 0) {
    return { mode: "TICKET_READY", ticketsRemaining: tickets };
  }
  return { mode: "AD_REQUIRED", ticketsRemaining: 0 };
}

export function resolvePureAdOrTicketPropUse(
  save: SaveV4,
  prop: PropKind,
  options: { readonly adProtected: boolean; readonly adGranted?: boolean },
): PurePropConsumeOutcome {
  if (options.adProtected) {
    return { ok: true, usedSource: "FREE_PROTECTED", nextSave: save };
  }
  if (save.inventory[prop] > 0) {
    const consumed = consumePropFromSave(save, prop);
    return {
      ok: consumed.ok,
      usedSource: consumed.ok ? "TICKET" : "REJECTED",
      nextSave: consumed.nextSave,
    };
  }
  if (options.adGranted === true) {
    return { ok: true, usedSource: "REWARDED_AD", nextSave: save };
  }
  return { ok: false, usedSource: "REJECTED", nextSave: save };
}

export function isFacilityMaxed(cfg: FacilityConfig, progress: FacilityProgress): boolean {
  return progress.level >= cfg.maxLevel && progress.segmentsLit >= 5;
}

export function getFacilityUpgradeCost(cfg: FacilityConfig, progress: FacilityProgress): number {
  const segIndex = Math.max(0, Math.min(4, progress.segmentsLit));
  const segBase = cfg.segmentCosts[segIndex] ?? cfg.segmentCosts[0];
  return segBase + Math.max(0, progress.level - 1) * cfg.levelCostStep;
}

function resolveNextUnlockItem(
  cfg: FacilityConfig,
  alreadyUnlocked: readonly ItemId[],
): ItemId | null {
  const owned = new Set<ItemId>(alreadyUnlocked);
  const candidates: readonly ItemId[] = [cfg.unlockItemId, ...cfg.milestoneItemIds];
  for (const itemId of candidates) {
    if (!owned.has(itemId)) {
      return itemId;
    }
  }
  return null;
}

export function upgradeFacilitySegment(
  save: SaveV4,
  facilityId: FacilityId,
  catalog: FacilitiesCatalog,
): FacilityUpgradeOutcome {
  const cfg = catalog.facilities.find((f) => f.id === facilityId);
  if (!cfg) {
    return {
      ok: false,
      reason: "MISSING_CONFIG",
      cost: 0,
      nextSave: save,
      leveledUp: false,
      triggeredUnlockItemId: null,
      sugarGemsGranted: 0,
    };
  }

  const progress = save.facilities[facilityId];
  if (isFacilityMaxed(cfg, progress)) {
    return {
      ok: false,
      reason: "MAX_LEVEL",
      cost: 0,
      nextSave: save,
      leveledUp: false,
      triggeredUnlockItemId: null,
      sugarGemsGranted: 0,
    };
  }

  const cost = getFacilityUpgradeCost(cfg, progress);
  if (save.coins < cost) {
    return {
      ok: false,
      reason: "INSUFFICIENT_COINS",
      cost,
      nextSave: save,
      leveledUp: false,
      triggeredUnlockItemId: null,
      sugarGemsGranted: 0,
    };
  }

  const nextSegRaw = progress.segmentsLit + 1;
  if (nextSegRaw < 5) {
    const nextProgress: FacilityProgress = {
      level: progress.level,
      segmentsLit: nextSegRaw as SegmentCount,
    };
    return {
      ok: true,
      cost,
      leveledUp: false,
      triggeredUnlockItemId: null,
      sugarGemsGranted: 0,
      nextSave: {
        ...save,
        coins: save.coins - cost,
        facilities: { ...save.facilities, [facilityId]: nextProgress },
      },
    };
  }

  const nextLevel = Math.min(cfg.maxLevel, progress.level + 1);
  const reachedCap = nextLevel >= cfg.maxLevel;
  const nextProgress: FacilityProgress = {
    level: nextLevel,
    segmentsLit: reachedCap ? 5 : 0,
  };
  const triggeredUnlockItemId = resolveNextUnlockItem(cfg, save.unlockedItems);
  const unlockedItems = triggeredUnlockItemId
    ? [...save.unlockedItems, triggeredUnlockItemId]
    : save.unlockedItems;
  const sugarGemsGranted = cfg.sugarGemReward;

  return {
    ok: true,
    cost,
    leveledUp: true,
    triggeredUnlockItemId,
    sugarGemsGranted,
    nextSave: {
      ...save,
      coins: save.coins - cost,
      sugarGems: save.sugarGems + sugarGemsGranted,
      shopLevel: save.shopLevel + 1,
      facilities: { ...save.facilities, [facilityId]: nextProgress },
      unlockedItems,
    },
  };
}

export function unlockOrToggleDecor(
  save: SaveV4,
  decorId: DecorId,
  catalog: FacilitiesCatalog,
): DecorActionOutcome {
  const cfg = catalog.decors.find((d) => d.id === decorId);
  if (!cfg) {
    return { ok: false, action: "missing", nextSave: save };
  }

  if (save.decorIds.includes(decorId)) {
    const isEquipped = save.equippedDecorIds.includes(decorId);
    const nextEquipped = isEquipped
      ? save.equippedDecorIds.filter((id) => id !== decorId)
      : [...save.equippedDecorIds, decorId];
    return {
      ok: true,
      action: isEquipped ? "unequipped" : "equipped",
      nextSave: { ...save, equippedDecorIds: nextEquipped },
    };
  }

  if (save.coins < cfg.costCoins || save.sugarGems < cfg.costSugarGems) {
    return { ok: false, action: "insufficient", nextSave: save };
  }

  return {
    ok: true,
    action: "unlocked",
    nextSave: {
      ...save,
      coins: save.coins - cfg.costCoins,
      sugarGems: save.sugarGems - cfg.costSugarGems,
      decorIds: [...save.decorIds, decorId],
      equippedDecorIds: [...save.equippedDecorIds, decorId],
    },
  };
}

export const toggleShopDecor = unlockOrToggleDecor;

export function claimDailyCheckIn(save: SaveV4, todayIso: string): CheckInClaimOutcome {
  if (!todayIso || save.lastCheckInDate === todayIso) {
    return {
      ok: false,
      dayNumber: Math.max(1, save.checkInDay),
      coinsGranted: 0,
      sugarGemsGranted: 0,
      propGranted: null,
      nextSave: save,
    };
  }

  const nextDayIndex = save.checkInDay % DAILY_CHECK_IN_REWARDS.length;
  const spec = DAILY_CHECK_IN_REWARDS[nextDayIndex] ?? DAILY_CHECK_IN_REWARDS[0];
  const dayNumber = spec?.day ?? 1;
  const coinsGranted = spec?.coins ?? 180;
  const sugarGemsGranted = spec?.sugarGems ?? 5;
  const propGranted = spec?.bonusProp ?? null;
  const nextInventory: PropInventory = propGranted
    ? { ...save.inventory, [propGranted]: save.inventory[propGranted] + 1 }
    : save.inventory;

  return {
    ok: true,
    dayNumber,
    coinsGranted,
    sugarGemsGranted,
    propGranted,
    nextSave: {
      ...save,
      coins: save.coins + coinsGranted,
      sugarGems: save.sugarGems + sugarGemsGranted,
      inventory: nextInventory,
      checkInDay: dayNumber,
      lastCheckInDate: todayIso,
    },
  };
}

export function claimDailyTask(
  save: SaveV4,
  taskId: DailyTaskId,
  todayIso: string,
): TaskClaimOutcome {
  const spec = DAILY_TASK_SPECS[taskId];
  const claimedToday = save.taskClaimsByDate[todayIso] ?? [];
  if (!todayIso || !spec || claimedToday.includes(taskId)) {
    return { ok: false, coinsGranted: 0, sugarGemsGranted: 0, nextSave: save };
  }

  return {
    ok: true,
    coinsGranted: spec.coins,
    sugarGemsGranted: spec.sugarGems,
    nextSave: {
      ...save,
      coins: save.coins + spec.coins,
      sugarGems: save.sugarGems + spec.sugarGems,
      dailyTaskState: resolveDailyTaskState(save, todayIso),
      taskClaimsByDate: {
        ...save.taskClaimsByDate,
        [todayIso]: [...claimedToday, taskId],
      },
    },
  };
}

export const claimDailyTaskReward = claimDailyTask;

export function consumePropFromSave(
  save: SaveV4,
  prop: PropKind,
): { readonly ok: boolean; readonly nextSave: SaveV4 } {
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

export function grantPropToSave(save: SaveV4, prop: PropKind, amount = 1): SaveV4 {
  return {
    ...save,
    inventory: {
      ...save.inventory,
      [prop]: Math.max(0, save.inventory[prop] + amount),
    },
  };
}

export function purchasePropWithCurrency(
  save: SaveV4,
  prop: PropKind,
  currency: "coins" | "sugarGems" = "coins",
): { readonly ok: boolean; readonly nextSave: SaveV4; readonly price: number } {
  if (currency === "sugarGems") {
    const gemPrice = PROP_SUGAR_GEM_PRICES[prop];
    if (save.sugarGems < gemPrice) {
      return { ok: false, nextSave: save, price: gemPrice };
    }
    return {
      ok: true,
      price: gemPrice,
      nextSave: {
        ...save,
        sugarGems: save.sugarGems - gemPrice,
        inventory: { ...save.inventory, [prop]: save.inventory[prop] + 1 },
      },
    };
  }

  const coinPrice = PROP_PRICES[prop];
  if (save.coins < coinPrice) {
    return { ok: false, nextSave: save, price: coinPrice };
  }
  return {
    ok: true,
    price: coinPrice,
    nextSave: {
      ...save,
      coins: save.coins - coinPrice,
      inventory: { ...save.inventory, [prop]: save.inventory[prop] + 1 },
    },
  };
}

export function computeTeashopStars(revivesUsed: number, maxSlotOccupancy: number): 1 | 2 | 3 {
  if (revivesUsed > 0) return 1;
  if (maxSlotOccupancy <= 5) return 3;
  return 2;
}

function computeFacilityStageCoinBonus(save: SaveV4, catalog?: FacilitiesCatalog): number {
  if (!catalog) {
    return Math.max(0, save.shopLevel - 1) * 5;
  }
  let bonus = 0;
  for (const cfg of catalog.facilities) {
    const prog = save.facilities[cfg.id];
    bonus += Math.max(0, prog.level - 1) * cfg.coinBonusPerStage;
  }
  return bonus;
}

function addBossVictoryGift(inv: PropInventory, grantGift: boolean): PropInventory {
  if (!grantGift) return inv;
  return {
    ...inv,
    undo: inv.undo + 1,
    shuffle: inv.shuffle + 1,
    moveOut: inv.moveOut + 1,
  };
}

function settleDailySpecialVictory(
  save: SaveV4,
  dailyDate: string,
  stepsUsed: number,
  stars: 1 | 2 | 3,
  sessionCoins: number,
  shopBonusCoins: number,
): StageVictorySettlement {
  const prevBest = save.dailyBestStepsByDate[dailyDate];
  const firstToday = prevBest === undefined;
  const bestSteps = firstToday ? stepsUsed : Math.min(prevBest, stepsUsed);
  const baseCoins = firstToday ? 160 : 50;
  const starBonusCoins = stars === 3 ? 35 : stars === 2 ? 15 : 0;
  const totalCoinsAwarded = baseCoins + starBonusCoins + shopBonusCoins + sessionCoins;
  const sugarGemsAwarded = firstToday ? 12 : 0;

  return {
    nextSave: {
      ...save,
      coins: save.coins + totalCoinsAwarded,
      sugarGems: save.sugarGems + sugarGemsAwarded,
      inventory: firstToday
        ? { ...save.inventory, moveOut: save.inventory.moveOut + 1 }
        : save.inventory,
      dailyBestStepsByDate: { ...save.dailyBestStepsByDate, [dailyDate]: bestSteps },
      activeSession: null,
    },
    starsEarned: stars,
    baseCoins,
    starBonusCoins,
    shopBonusCoins,
    totalCoinsAwarded,
    sugarGemsAwarded,
    bossGiftGranted: firstToday,
    firstClear: firstToday,
  };
}

const FIRST_CLEAR_STAR_BONUS: Readonly<Record<1 | 2 | 3, number>> = {
  1: 0,
  2: 20,
  3: 45,
};

const FIRST_CLEAR_GEMS_BY_STARS: Readonly<Record<1 | 2 | 3, number>> = {
  1: 5,
  2: 5,
  3: 8,
};

function computeCampaignRewards(
  wasDone: boolean,
  isBoss: boolean,
  stars: 1 | 2 | 3,
  shopBonusCoins: number,
  sessionCoins: number,
): {
  readonly baseCoins: number;
  readonly starBonusCoins: number;
  readonly activeShopBonus: number;
  readonly totalCoinsAwarded: number;
  readonly sugarGemsAwarded: number;
} {
  if (wasDone) {
    const activeShopBonus = Math.round(shopBonusCoins * 0.25);
    return {
      baseCoins: 40,
      starBonusCoins: 10,
      activeShopBonus,
      totalCoinsAwarded: 50 + activeShopBonus + sessionCoins,
      sugarGemsAwarded: 0,
    };
  }
  const baseCoins = isBoss ? 240 : 110;
  const starBonusCoins = FIRST_CLEAR_STAR_BONUS[stars];
  const sugarGemsAwarded = isBoss ? 25 : FIRST_CLEAR_GEMS_BY_STARS[stars];
  return {
    baseCoins,
    starBonusCoins,
    activeShopBonus: shopBonusCoins,
    totalCoinsAwarded: baseCoins + starBonusCoins + shopBonusCoins + sessionCoins,
    sugarGemsAwarded,
  };
}

export function applyStageVictoryToSave(
  save: SaveV4,
  input: StageVictoryInput,
): StageVictorySettlement {
  const stars = computeTeashopStars(input.revivesUsed ?? 0, input.maxSlotOccupancy ?? 3);
  const sessionCoins = Math.max(0, input.sessionCoins ?? 0);
  const shopBonusCoins = computeFacilityStageCoinBonus(save, input.catalog);

  if (input.dailyDate) {
    return settleDailySpecialVictory(
      save,
      input.dailyDate,
      input.stepsUsed,
      stars,
      sessionCoins,
      shopBonusCoins,
    );
  }

  const level = input.clearedLevel;
  const totalStages = Math.max(1, input.totalCampaignLevels ?? 80);
  const wasDone = save.completedLevelIds.includes(level.id);
  const firstClear = !wasDone;
  const isBoss = level.isBoss === true;
  const rew = computeCampaignRewards(wasDone, isBoss, stars, shopBonusCoins, sessionCoins);

  const prevStar = save.bestStarsByLevel[level.id] ?? 1;
  const bestStar = (wasDone ? Math.max(prevStar, stars) : stars) as 1 | 2 | 3;
  const completedSet = new Set([...save.completedLevelIds, level.id]);
  const nextIndex = Math.max(save.unlockedLevelIndex, Math.min(totalStages, level.index + 1));
  const bossGiftGranted = firstClear && isBoss;

  return {
    nextSave: {
      ...save,
      unlockedLevelIndex: nextIndex,
      completedLevelIds: [...completedSet],
      bestStarsByLevel: { ...save.bestStarsByLevel, [level.id]: bestStar },
      coins: save.coins + rew.totalCoinsAwarded,
      sugarGems: save.sugarGems + rew.sugarGemsAwarded,
      inventory: addBossVictoryGift(save.inventory, bossGiftGranted),
      tutorialCompleted: save.tutorialCompleted || nextIndex >= 3,
      activeSession: null,
    },
    starsEarned: stars,
    baseCoins: rew.baseCoins,
    starBonusCoins: rew.starBonusCoins,
    shopBonusCoins: rew.activeShopBonus,
    totalCoinsAwarded: rew.totalCoinsAwarded,
    sugarGemsAwarded: rew.sugarGemsAwarded,
    bossGiftGranted,
    firstClear,
  };
}

export const settleMatch3Victory = applyStageVictoryToSave;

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
      stageTitle: "云朵初开张",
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
    stageTitle: current?.title ?? "云朵茶铺",
    isBoss: current?.isBoss === true,
    completedCount: Math.min(levels.length, Math.max(0, unlockedIndex)),
    allCampaignFinished: unlockedIndex >= levels.length,
  };
}
