import type { ItemId } from "../../configs/types";

export const TRAY_CAPACITY = 7;
export const EXPANDED_TRAY_CAPACITY = 8;
export const MATCH_TRIPLET_SIZE = 3;
export const DANGER_SLOT_THRESHOLD = 5;

export interface TraySlot {
  readonly itemId: string;
  readonly itemType: ItemId;
}

export interface TrayInsertResult {
  readonly slots: readonly TraySlot[];
  readonly insertedAtIndex: number;
  readonly clearedItemType: ItemId | null;
  readonly clearedItemIds: readonly string[];
  readonly isDangerZone: boolean;
  readonly isFullDeadlock: boolean;
}

function findGroupedInsertIndex(slots: readonly TraySlot[], itemType: ItemId): number {
  for (let i = slots.length - 1; i >= 0; i -= 1) {
    const slot = slots[i];
    if (slot && slot.itemType === itemType) {
      return i + 1;
    }
  }
  return slots.length;
}

function extractMatchingTriplet(slots: readonly TraySlot[]): {
  readonly itemType: ItemId;
  readonly matchedIds: readonly string[];
} | null {
  const grouped = new Map<ItemId, string[]>();
  for (const slot of slots) {
    const bucket = grouped.get(slot.itemType) ?? [];
    bucket.push(slot.itemId);
    if (bucket.length === MATCH_TRIPLET_SIZE) {
      return { itemType: slot.itemType, matchedIds: bucket };
    }
    grouped.set(slot.itemType, bucket);
  }
  return null;
}

export function insertIntoTray(
  currentSlots: readonly TraySlot[],
  entry: TraySlot,
  effectiveCapacity: number = TRAY_CAPACITY,
): TrayInsertResult {
  const cap = Math.max(4, effectiveCapacity);
  const dangerLine = Math.max(3, cap - 2);
  const insertedAtIndex = findGroupedInsertIndex(currentSlots, entry.itemType);
  const afterInsert = [
    ...currentSlots.slice(0, insertedAtIndex),
    entry,
    ...currentSlots.slice(insertedAtIndex),
  ];

  const triplet = extractMatchingTriplet(afterInsert);
  if (triplet) {
    const clearSet = new Set(triplet.matchedIds);
    const remaining = afterInsert.filter((slot) => !clearSet.has(slot.itemId));
    return {
      slots: remaining,
      insertedAtIndex,
      clearedItemType: triplet.itemType,
      clearedItemIds: triplet.matchedIds,
      isDangerZone: remaining.length >= dangerLine,
      isFullDeadlock: false,
    };
  }

  return {
    slots: afterInsert,
    insertedAtIndex,
    clearedItemType: null,
    clearedItemIds: [],
    isDangerZone: afterInsert.length >= dangerLine,
    isFullDeadlock: afterInsert.length >= cap,
  };
}
