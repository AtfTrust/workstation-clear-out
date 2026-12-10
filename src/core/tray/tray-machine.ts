import type { ItemId, TrayFlightState } from "../../configs/types";

export const TRAY_CAPACITY = 7;
export const MATCH_TRIPLET_SIZE = 3;
export const DANGER_SLOT_THRESHOLD = 5;

export interface TraySlot {
  readonly itemId: string;
  readonly itemType: ItemId;
  readonly flightState: TrayFlightState;
}

export interface TraySlotInput {
  readonly itemId: string;
  readonly itemType: ItemId;
  readonly flightState?: TrayFlightState;
}

export interface TrayTripletMatch {
  readonly itemType: ItemId;
  readonly matchedIds: readonly string[];
  readonly centerSlotIndex: number;
}

export interface TrayInsertResult {
  readonly slots: readonly TraySlot[];
  readonly insertedAtIndex: number;
  readonly clearedItemType: ItemId | null;
  readonly clearedItemIds: readonly string[];
  readonly clearedCenterSlotIndex: number;
  readonly isDangerZone: boolean;
  readonly isFullDeadlock: boolean;
  readonly rejectedFull: boolean;
}

export interface TrayLandResult {
  readonly slots: readonly TraySlot[];
  readonly landedSlotIndex: number;
  readonly triplet: TrayTripletMatch | null;
  readonly hasFlyingTiles: boolean;
}

export function hasFlyingSlots(slots: readonly TraySlot[]): boolean {
  return slots.some((slot) => slot.flightState === "flying");
}

export function findGroupedInsertIndex(slots: readonly TraySlot[], itemType: ItemId): number {
  for (let i = slots.length - 1; i >= 0; i -= 1) {
    const slot = slots[i];
    if (slot && slot.itemType === itemType) {
      return i + 1;
    }
  }
  return slots.length;
}

export function extractLandedTriplet(slots: readonly TraySlot[]): TrayTripletMatch | null {
  const grouped = new Map<ItemId, { ids: string[]; indices: number[] }>();
  for (let idx = 0; idx < slots.length; idx += 1) {
    const slot = slots[idx];
    if (!slot || slot.flightState !== "landed") continue;
    const bucket = grouped.get(slot.itemType) ?? { ids: [], indices: [] };
    bucket.ids.push(slot.itemId);
    bucket.indices.push(idx);
    if (bucket.ids.length === MATCH_TRIPLET_SIZE) {
      return {
        itemType: slot.itemType,
        matchedIds: bucket.ids,
        centerSlotIndex: bucket.indices[1] ?? idx,
      };
    }
    grouped.set(slot.itemType, bucket);
  }
  return null;
}

export function insertIntoTray(
  currentSlots: readonly TraySlot[],
  entry: TraySlotInput,
  effectiveCapacity: number = TRAY_CAPACITY,
): TrayInsertResult {
  const cap = Math.max(4, effectiveCapacity);
  const dangerLine = Math.max(3, cap - 2);

  if (currentSlots.length >= cap) {
    return {
      slots: currentSlots,
      insertedAtIndex: -1,
      clearedItemType: null,
      clearedItemIds: [],
      clearedCenterSlotIndex: -1,
      isDangerZone: true,
      isFullDeadlock: !hasFlyingSlots(currentSlots),
      rejectedFull: true,
    };
  }

  const normalized: TraySlot = {
    itemId: entry.itemId,
    itemType: entry.itemType,
    flightState: entry.flightState ?? "landed",
  };
  const insertedAtIndex = findGroupedInsertIndex(currentSlots, normalized.itemType);
  const afterInsert: readonly TraySlot[] = [
    ...currentSlots.slice(0, insertedAtIndex),
    normalized,
    ...currentSlots.slice(insertedAtIndex),
  ];

  if (normalized.flightState === "landed") {
    const triplet = extractLandedTriplet(afterInsert);
    if (triplet) {
      const clearSet = new Set(triplet.matchedIds);
      const remaining = afterInsert.filter((slot) => !clearSet.has(slot.itemId));
      return {
        slots: remaining,
        insertedAtIndex,
        clearedItemType: triplet.itemType,
        clearedItemIds: triplet.matchedIds,
        clearedCenterSlotIndex: triplet.centerSlotIndex,
        isDangerZone: remaining.length >= dangerLine,
        isFullDeadlock: false,
        rejectedFull: false,
      };
    }
  }

  const flyingRemains = hasFlyingSlots(afterInsert);
  return {
    slots: afterInsert,
    insertedAtIndex,
    clearedItemType: null,
    clearedItemIds: [],
    clearedCenterSlotIndex: -1,
    isDangerZone: afterInsert.length >= dangerLine,
    isFullDeadlock: !flyingRemains && afterInsert.length >= cap,
    rejectedFull: false,
  };
}

export function landSlotInTray(currentSlots: readonly TraySlot[], itemId: string): TrayLandResult {
  let landedSlotIndex = -1;
  const nextSlots = currentSlots.map((slot, idx) => {
    if (slot.itemId === itemId) {
      landedSlotIndex = idx;
      return slot.flightState === "landed" ? slot : { ...slot, flightState: "landed" as const };
    }
    return slot;
  });

  return {
    slots: nextSlots,
    landedSlotIndex,
    triplet: landedSlotIndex >= 0 ? extractLandedTriplet(nextSlots) : null,
    hasFlyingTiles: hasFlyingSlots(nextSlots),
  };
}
