import { COZY_TOKENS } from "../configs/theme-tokens";
import type {
  CopyCatalog,
  DailyTaskId,
  DecorId,
  FacilitiesCatalog,
  FacilityConfig,
  FacilityId,
  FilterCategoryId,
  ItemId,
  SaveV4,
  ShopDecorConfig,
} from "../configs/types";
import type { CozyUpgradeCardInput } from "../core/cozy-layout";
import {
  type CheckInClaimOutcome,
  DAILY_TASK_SPECS,
  type DecorActionOutcome,
  type FacilityUpgradeOutcome,
  type TaskClaimOutcome,
  claimDailyCheckIn,
  claimDailyTask,
  formatCompactCurrency,
  getFacilityUpgradeCost,
  isFacilityMaxed,
  unlockOrToggleDecor,
  upgradeFacilitySegment,
} from "../core/teashop-meta";
import type { DailyTaskProgressSnapshot } from "../render/overlay-painter";
import type { UpgradeCardRenderMeta } from "../render/upgrade-drawer-painter";

export interface UpgradeDrawerViewModel {
  readonly cards: readonly CozyUpgradeCardInput[];
  readonly cardMetaById: Readonly<Record<string, UpgradeCardRenderMeta>>;
}

function countTotalUpgradedSegments(save: SaveV4): number {
  let total = 0;
  for (const prog of Object.values(save.facilities)) {
    total += Math.max(0, prog.level - 1) * 5 + prog.segmentsLit;
  }
  return total;
}

function buildFacilityCardPair(
  fac: FacilityConfig,
  save: SaveV4,
  copy: CopyCatalog,
): { readonly card: CozyUpgradeCardInput; readonly meta: UpgradeCardRenderMeta } {
  const prog = save.facilities[fac.id];
  const maxed = isFacilityMaxed(fac, prog);
  const cost = getFacilityUpgradeCost(fac, prog);

  return {
    card: {
      id: fac.id,
      name: fac.name,
      levelLabel: `Lv.${prog.level}`,
      segmentsLit: prog.segmentsLit,
      actionLabel: maxed ? copy.maxLevelLabel : copy.upgradeAction,
      priceLabel: maxed ? "" : formatCompactCurrency(cost),
    },
    meta: {
      id: fac.id,
      spriteId: fac.spriteId,
      currencyKind: maxed ? "none" : "coin",
      buttonVariant: maxed ? "sky" : "mint",
    },
  };
}

function resolveLockedDecorCurrency(decor: ShopDecorConfig): {
  readonly priceLabel: string;
  readonly currencyKind: "none" | "sugar_gem" | "coin";
} {
  if (decor.costCoins === 0 && decor.costSugarGems > 0) {
    return {
      priceLabel: formatCompactCurrency(decor.costSugarGems),
      currencyKind: "sugar_gem",
    };
  }
  if (decor.costCoins > 0) {
    return {
      priceLabel: formatCompactCurrency(decor.costCoins),
      currencyKind: "coin",
    };
  }
  return { priceLabel: "", currencyKind: "none" };
}

function resolveDecorPricing(
  decor: ShopDecorConfig,
  owned: boolean,
  equipped: boolean,
  copy: CopyCatalog,
): {
  readonly actionLabel: string;
  readonly priceLabel: string;
  readonly currencyKind: "none" | "sugar_gem" | "coin";
  readonly buttonVariant: "sky" | "mint" | "honey";
} {
  if (owned) {
    return {
      actionLabel: equipped ? copy.decorEquipped : copy.decorEquip,
      priceLabel: "",
      currencyKind: "none",
      buttonVariant: equipped ? "sky" : "mint",
    };
  }
  const locked = resolveLockedDecorCurrency(decor);
  return {
    actionLabel: copy.decorUnlock,
    priceLabel: locked.priceLabel,
    currencyKind: locked.currencyKind,
    buttonVariant: "honey",
  };
}

function buildDecorCardPair(
  decor: ShopDecorConfig,
  save: SaveV4,
  copy: CopyCatalog,
): { readonly card: CozyUpgradeCardInput; readonly meta: UpgradeCardRenderMeta } {
  const owned = save.decorIds.includes(decor.id);
  const equipped = save.equippedDecorIds.includes(decor.id);
  const pricing = resolveDecorPricing(decor, owned, equipped, copy);

  return {
    card: {
      id: decor.id,
      name: decor.name,
      levelLabel: "装饰",
      segmentsLit: equipped ? 5 : 0,
      actionLabel: pricing.actionLabel,
      priceLabel: pricing.priceLabel,
    },
    meta: {
      id: decor.id,
      iconId: "dock_decor",
      accentHex: decor.accentHex,
      tagLine: decor.tagLine,
      currencyKind: pricing.currencyKind,
      buttonVariant: pricing.buttonVariant,
      hideSegments: true,
    },
  };
}

export class ShopController {
  private activeDrawerTab: "upgrade" | "decor" = "upgrade";
  private activeFilter: FilterCategoryId = "all";
  private drawerScrollOffsetPx = 0;
  private shelfCatalogFilter: FilterCategoryId = "all";
  private shelfCatalogPage = 0;
  private selectedStageIndex = 0;
  private stageMapPage = 0;
  private pendingUnlockItemId: ItemId = "cloud_milktea";
  private trackedIsoDate = "";
  private stagesClearedToday = 0;
  private segmentsUpgradedToday = 0;
  private triosMatchedToday = 0;

  public syncWithSave(save: SaveV4, totalLevels: number): void {
    const maxStage = Math.max(0, Math.min(Math.max(0, totalLevels - 1), save.unlockedLevelIndex));
    this.selectedStageIndex = maxStage;
    this.stageMapPage = Math.trunc(maxStage / 16);
  }

  private ensureDailyCountersDate(todayIso: string): void {
    if (this.trackedIsoDate === todayIso) return;
    this.trackedIsoDate = todayIso;
    this.stagesClearedToday = 0;
    this.segmentsUpgradedToday = 0;
    this.triosMatchedToday = 0;
  }

  public recordStageCleared(todayIso: string): void {
    this.ensureDailyCountersDate(todayIso);
    this.stagesClearedToday += 1;
  }

  public recordTriosMatched(todayIso: string, count: number): void {
    this.ensureDailyCountersDate(todayIso);
    this.triosMatchedToday += Math.max(0, count);
  }

  public getDailyTaskProgress(save: SaveV4, todayIso: string): DailyTaskProgressSnapshot {
    this.ensureDailyCountersDate(todayIso);
    return {
      clear_1_stage: Math.max(this.stagesClearedToday, save.completedLevelIds.length > 0 ? 1 : 0),
      upgrade_2_segs: Math.max(this.segmentsUpgradedToday, countTotalUpgradedSegments(save)),
      match_30_trios: Math.max(this.triosMatchedToday, save.completedLevelIds.length * 10),
    };
  }

  public getActiveDrawerTab(): "upgrade" | "decor" {
    return this.activeDrawerTab;
  }

  public setActiveDrawerTab(tab: "upgrade" | "decor"): void {
    if (this.activeDrawerTab === tab) return;
    this.activeDrawerTab = tab;
    this.drawerScrollOffsetPx = 0;
  }

  public toggleDrawerTab(): void {
    this.setActiveDrawerTab(this.activeDrawerTab === "upgrade" ? "decor" : "upgrade");
  }

  public getActiveFilter(): FilterCategoryId {
    return this.activeFilter;
  }

  public setActiveFilter(filter: FilterCategoryId): void {
    this.activeFilter = filter;
    this.drawerScrollOffsetPx = 0;
  }

  public getDrawerScrollOffsetPx(): number {
    return this.drawerScrollOffsetPx;
  }

  public resetDrawerScroll(): void {
    this.drawerScrollOffsetPx = 0;
  }

  public scrollDrawerBy(
    deltaY: number,
    cardCount: number,
    listHeightPx: number,
    vScale: number,
  ): void {
    const cardH = Math.round(COZY_TOKENS.layout390x844.drawer.card.height * vScale);
    const gap = Math.round(COZY_TOKENS.layout390x844.drawer.list.gap * vScale);
    const contentH = cardCount > 0 ? cardCount * cardH + (cardCount - 1) * gap + 8 : 0;
    const maxScroll = Math.max(0, contentH - listHeightPx);
    this.drawerScrollOffsetPx = Math.max(
      0,
      Math.min(maxScroll, this.drawerScrollOffsetPx + deltaY),
    );
  }

  public getShelfCatalogFilter(): FilterCategoryId {
    return this.shelfCatalogFilter;
  }

  public setShelfCatalogFilter(filter: FilterCategoryId): void {
    this.shelfCatalogFilter = filter;
    this.shelfCatalogPage = 0;
  }

  public getShelfCatalogPage(): number {
    return this.shelfCatalogPage;
  }

  public advanceShelfCatalogPage(catalog: FacilitiesCatalog): void {
    const filtered =
      this.shelfCatalogFilter === "all"
        ? catalog.items
        : catalog.items.filter((i) => i.category === this.shelfCatalogFilter);
    const totalPages = Math.max(1, Math.ceil(filtered.length / 9));
    this.shelfCatalogPage = (this.shelfCatalogPage + 1) % totalPages;
  }

  public getSelectedStageIndex(): number {
    return this.selectedStageIndex;
  }

  public selectStageIndex(index: number, save: SaveV4, totalLevels: number): boolean {
    const maxAllowed = Math.min(Math.max(0, totalLevels - 1), save.unlockedLevelIndex);
    if (index < 0 || index > maxAllowed) return false;
    this.selectedStageIndex = index;
    this.stageMapPage = Math.trunc(index / 16);
    return true;
  }

  public getStageMapPage(): number {
    return this.stageMapPage;
  }

  public stepStageMapPage(delta: -1 | 1, totalLevels: number): void {
    const totalPages = Math.max(1, Math.ceil(totalLevels / 16));
    this.stageMapPage = Math.max(0, Math.min(totalPages - 1, this.stageMapPage + delta));
  }

  public getPendingUnlockItemId(): ItemId {
    return this.pendingUnlockItemId;
  }

  public setPendingUnlockItemId(itemId: ItemId): void {
    this.pendingUnlockItemId = itemId;
  }

  public getUnlockItemDisplayName(catalog: FacilitiesCatalog): string {
    const found = catalog.items.find((it) => it.id === this.pendingUnlockItemId);
    return found?.name ?? COZY_TOKENS.prototypeBenchmark.unlockItemLabel;
  }

  public buildUpgradeDrawerViewModel(
    save: SaveV4,
    catalog: FacilitiesCatalog,
    copy: CopyCatalog,
  ): UpgradeDrawerViewModel {
    const cards: CozyUpgradeCardInput[] = [];
    const cardMetaById: Record<string, UpgradeCardRenderMeta> = {};

    if (this.activeDrawerTab === "decor") {
      for (const decor of catalog.decors) {
        const pair = buildDecorCardPair(decor, save, copy);
        cards.push(pair.card);
        cardMetaById[decor.id] = pair.meta;
      }
      return { cards, cardMetaById };
    }

    const visibleFacilities =
      this.activeFilter === "all"
        ? catalog.facilities
        : catalog.facilities.filter((f) => f.category === this.activeFilter);

    for (const fac of visibleFacilities) {
      const pair = buildFacilityCardPair(fac, save, copy);
      cards.push(pair.card);
      cardMetaById[fac.id] = pair.meta;
    }
    return { cards, cardMetaById };
  }

  public upgradeFacility(
    save: SaveV4,
    facilityId: FacilityId,
    catalog: FacilitiesCatalog,
    todayIso: string,
  ): FacilityUpgradeOutcome {
    const outcome = upgradeFacilitySegment(save, facilityId, catalog);
    if (!outcome.ok) return outcome;

    this.ensureDailyCountersDate(todayIso);
    this.segmentsUpgradedToday += 1;
    if (outcome.triggeredUnlockItemId) {
      this.pendingUnlockItemId = outcome.triggeredUnlockItemId;
    }
    return outcome;
  }

  public handleDecorCardAction(
    save: SaveV4,
    decorId: DecorId,
    catalog: FacilitiesCatalog,
  ): DecorActionOutcome {
    return unlockOrToggleDecor(save, decorId, catalog);
  }

  public handleCheckInClaim(save: SaveV4, todayIso: string): CheckInClaimOutcome {
    return claimDailyCheckIn(save, todayIso);
  }

  public handleDailyTaskClaim(
    save: SaveV4,
    taskId: DailyTaskId,
    todayIso: string,
  ): { readonly ready: boolean; readonly outcome: TaskClaimOutcome } {
    const progress = this.getDailyTaskProgress(save, todayIso);
    const spec = DAILY_TASK_SPECS[taskId];
    if (progress[taskId] < spec.targetCount) {
      return {
        ready: false,
        outcome: { ok: false, coinsGranted: 0, sugarGemsGranted: 0, nextSave: save },
      };
    }
    return { ready: true, outcome: claimDailyTask(save, taskId, todayIso) };
  }
}
