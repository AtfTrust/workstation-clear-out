import type { CompendiumEntryConfig, ItemCategoryId } from "../../configs/types";

export interface CompendiumItemProgress {
  readonly itemId: ItemCategoryId;
  readonly name: string;
  readonly clearedTriplets: number;
  readonly requiredTriplets: number;
  readonly unlocked: boolean;
  readonly progressRatio: number;
  readonly remainingToUnlock: number;
}

export interface CompendiumSummary {
  readonly unlockedCount: number;
  readonly totalCount: number;
  readonly items: readonly CompendiumItemProgress[];
  readonly nearestHookItem: CompendiumItemProgress | null;
}

export class CompendiumMachine {
  private readonly entries: readonly CompendiumEntryConfig[];
  private readonly counts = new Map<ItemCategoryId, number>();

  public constructor(
    entries: readonly CompendiumEntryConfig[],
    initialCounts?: Readonly<Partial<Record<ItemCategoryId, number>>>
  ) {
    this.entries = entries;
    for (const entry of entries) {
      const seedCount = initialCounts?.[entry.itemId] ?? 0;
      this.counts.set(entry.itemId, Math.max(0, Math.trunc(seedCount)));
    }
  }

  public recordTripletCleared(itemId: ItemCategoryId): CompendiumItemProgress | null {
    const prev = this.counts.get(itemId) ?? 0;
    const next = prev + 1;
    this.counts.set(itemId, next);
    const config = this.entries.find((e) => e.itemId === itemId);
    if (!config) {
      return null;
    }
    return this.toProgress(config, next);
  }

  public exportCounts(): Record<ItemCategoryId, number> {
    return {
      coffee_cup: this.counts.get("coffee_cup") ?? 0,
      sticky_note: this.counts.get("sticky_note") ?? 0,
      keycap: this.counts.get("keycap") ?? 0,
      paperclip: this.counts.get("paperclip") ?? 0,
      wireless_mouse: this.counts.get("wireless_mouse") ?? 0,
      stapler: this.counts.get("stapler") ?? 0,
      usb_drive: this.counts.get("usb_drive") ?? 0,
      earbuds: this.counts.get("earbuds") ?? 0,
      energy_drink: this.counts.get("energy_drink") ?? 0,
      binder_clip: this.counts.get("binder_clip") ?? 0,
      desk_cactus: this.counts.get("desk_cactus") ?? 0,
      rubber_duck: this.counts.get("rubber_duck") ?? 0
    };
  }

  public getSummary(): CompendiumSummary {
    const items = this.entries.map((entry) =>
      this.toProgress(entry, this.counts.get(entry.itemId) ?? 0)
    );
    const unlockedCount = items.filter((i) => i.unlocked).length;
    const locked = items
      .filter((i) => !i.unlocked)
      .sort((a, b) => b.progressRatio - a.progressRatio || a.remainingToUnlock - b.remainingToUnlock);

    return {
      unlockedCount,
      totalCount: items.length,
      items,
      nearestHookItem: locked[0] ?? null
    };
  }

  private toProgress(config: CompendiumEntryConfig, count: number): CompendiumItemProgress {
    const req = Math.max(1, config.unlockTripletsRequired);
    const unlocked = count >= req;
    return {
      itemId: config.itemId,
      name: config.name,
      clearedTriplets: count,
      requiredTriplets: req,
      unlocked,
      progressRatio: Math.min(1, count / req),
      remainingToUnlock: Math.max(0, req - count)
    };
  }
}
