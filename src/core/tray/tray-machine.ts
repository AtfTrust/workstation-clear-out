import type { ItemCategoryId } from "../../configs/types";

export interface TraySlotEntry {
  readonly tileId: string;
  readonly itemType: ItemCategoryId;
  readonly inFlight: boolean;
}

export interface ReserveSlotOptions {
  readonly tileId: string;
  readonly itemType: ItemCategoryId;
}

export interface ReserveSlotResult {
  readonly accepted: boolean;
  readonly targetIndex: number;
  readonly shiftedFromIndex: number;
  readonly predictedMatch: boolean;
  readonly slots: readonly TraySlotEntry[];
}

export interface ArrivalCommitResult {
  readonly eliminatedItemType: ItemCategoryId | null;
  readonly eliminatedTileIds: readonly string[];
  readonly isDeadlocked: boolean;
  readonly isCrisisZone: boolean;
  readonly slots: readonly TraySlotEntry[];
}

const BASE_TRAY_CAPACITY = 7;
const EXTRA_TRAY_CAPACITY = 8;
const MATCH_COUNT = 3;

export class TrayMachine {
  private capacity: number = BASE_TRAY_CAPACITY;
  private slots: TraySlotEntry[] = [];
  private insertionHistory: string[] = [];

  public getCapacity(): number {
    return this.capacity;
  }

  public getSlots(): readonly TraySlotEntry[] {
    return [...this.slots];
  }

  public hasInFlight(): boolean {
    return this.slots.some((slot) => slot.inFlight);
  }

  public reset(): void {
    this.capacity = BASE_TRAY_CAPACITY;
    this.slots = [];
    this.insertionHistory = [];
  }

  public unlockExtraSlot(): boolean {
    if (this.capacity >= EXTRA_TRAY_CAPACITY) {
      return false;
    }
    this.capacity = EXTRA_TRAY_CAPACITY;
    return true;
  }

  public reserveSlot(options: Readonly<ReserveSlotOptions>): ReserveSlotResult {
    if (this.slots.length >= this.capacity) {
      return {
        accepted: false,
        targetIndex: -1,
        shiftedFromIndex: -1,
        predictedMatch: false,
        slots: this.getSlots()
      };
    }

    const insertAt = this.findInsertIndex(options.itemType);
    const shiftedFromIndex = insertAt < this.slots.length ? insertAt : -1;
    const entry: TraySlotEntry = {
      tileId: options.tileId,
      itemType: options.itemType,
      inFlight: true
    };

    this.slots.splice(insertAt, 0, entry);
    this.insertionHistory.push(options.tileId);
    const sameTypeTotal = this.slots.filter((s) => s.itemType === options.itemType).length;

    return {
      accepted: true,
      targetIndex: insertAt,
      shiftedFromIndex,
      predictedMatch: sameTypeTotal >= MATCH_COUNT,
      slots: this.getSlots()
    };
  }

  public commitArrival(tileId: string): ArrivalCommitResult {
    const idx = this.slots.findIndex((slot) => slot.tileId === tileId);
    if (idx >= 0) {
      const target = this.slots[idx];
      if (target) {
        this.slots[idx] = { ...target, inFlight: false };
      }
    }

    const matchGroup = this.findLandedTriplet();
    if (matchGroup) {
      const removedIds = new Set(matchGroup.map((entry) => entry.tileId));
      this.slots = this.slots.filter((slot) => !removedIds.has(slot.tileId));
      this.insertionHistory = this.insertionHistory.filter((id) => !removedIds.has(id));
      const firstMatched = matchGroup[0];
      return {
        eliminatedItemType: firstMatched ? firstMatched.itemType : null,
        eliminatedTileIds: [...removedIds],
        isDeadlocked: false,
        isCrisisZone: this.slots.length >= this.capacity - 1,
        slots: this.getSlots()
      };
    }

    const allLanded = !this.hasInFlight();
    const isDeadlocked = allLanded && this.slots.length >= this.capacity;
    return {
      eliminatedItemType: null,
      eliminatedTileIds: [],
      isDeadlocked,
      isCrisisZone: this.slots.length >= this.capacity - 1,
      slots: this.getSlots()
    };
  }

  public popLastLanded(): TraySlotEntry | null {
    for (let i = this.insertionHistory.length - 1; i >= 0; i -= 1) {
      const candidateId = this.insertionHistory[i];
      const slotIdx = this.slots.findIndex((s) => s.tileId === candidateId && !s.inFlight);
      if (slotIdx >= 0) {
        const removed = this.slots[slotIdx];
        this.slots.splice(slotIdx, 1);
        this.insertionHistory.splice(i, 1);
        return removed ?? null;
      }
    }
    return null;
  }

  public evictForRevive(maxEvictCount = 3): TraySlotEntry[] {
    const evicted: TraySlotEntry[] = [];
    const remaining: TraySlotEntry[] = [];
    for (const slot of this.slots) {
      if (!slot.inFlight && evicted.length < maxEvictCount) {
        evicted.push(slot);
      } else {
        remaining.push(slot);
      }
    }
    const evictedIds = new Set(evicted.map((e) => e.tileId));
    this.slots = remaining;
    this.insertionHistory = this.insertionHistory.filter((id) => !evictedIds.has(id));
    return evicted;
  }

  private findInsertIndex(itemType: ItemCategoryId): number {
    for (let i = this.slots.length - 1; i >= 0; i -= 1) {
      const current = this.slots[i];
      if (current && current.itemType === itemType) {
        return i + 1;
      }
    }
    return this.slots.length;
  }

  private findLandedTriplet(): TraySlotEntry[] | null {
    const grouped = new Map<ItemCategoryId, TraySlotEntry[]>();
    for (const slot of this.slots) {
      if (slot.inFlight) {
        continue;
      }
      const list = grouped.get(slot.itemType) ?? [];
      list.push(slot);
      if (list.length === MATCH_COUNT) {
        return list;
      }
      grouped.set(slot.itemType, list);
    }
    return null;
  }
}
