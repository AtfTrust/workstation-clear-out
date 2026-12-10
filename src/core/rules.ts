import type { DeskItem, DeskObstacle, DeskState, ItemId } from "../configs/types";
import { SeededPRNG } from "./prng/seeded-prng";
import type { TraySlot } from "./tray/tray-machine";

export interface PickEvaluation {
  readonly canPick: boolean;
  readonly blockerItemIds: readonly string[];
  readonly blockerObstacleIds: readonly string[];
}

export function doFootprintsOverlap(ax: number, ay: number, bx: number, by: number): boolean {
  return Math.abs(ax - bx) <= 1 && Math.abs(ay - by) <= 1;
}

export function isObstacleBlocking(obstacle: DeskObstacle): boolean {
  if (obstacle.kind === "sleeping_cat") {
    return obstacle.remainingZzz > 0;
  }
  return true;
}

function isOtherItemCoveringTarget(other: DeskItem, target: DeskItem): boolean {
  if (other.id === target.id) return false;
  if (other.layer > target.layer && doFootprintsOverlap(other.hx, other.hy, target.hx, target.hy)) {
    return true;
  }
  return (
    other.layer === target.layer &&
    other.hx === target.hx &&
    other.hy === target.hy &&
    (other.folderDepth ?? 0) > (target.folderDepth ?? 0)
  );
}

export function evaluateItemPick(desk: DeskState, itemId: string): PickEvaluation {
  const target = desk.items.find((item) => item.id === itemId);
  if (!target) {
    return { canPick: false, blockerItemIds: [], blockerObstacleIds: [] };
  }

  const blockerItemIds: string[] = [];
  for (const other of desk.items) {
    if (isOtherItemCoveringTarget(other, target)) {
      blockerItemIds.push(other.id);
    }
  }

  const blockerObstacleIds: string[] = [];
  for (const obs of desk.obstacles) {
    if (
      obs.layer > target.layer &&
      isObstacleBlocking(obs) &&
      doFootprintsOverlap(obs.hx, obs.hy, target.hx, target.hy)
    ) {
      blockerObstacleIds.push(obs.id);
    }
  }

  return {
    canPick: blockerItemIds.length === 0 && blockerObstacleIds.length === 0,
    blockerItemIds,
    blockerObstacleIds,
  };
}

export function listFloatingItemIds(desk: DeskState): string[] {
  const uncovered: string[] = [];
  for (const item of desk.items) {
    if (evaluateItemPick(desk, item.id).canPick) {
      uncovered.push(item.id);
    }
  }
  return uncovered;
}

export function revealFloatingStickyNotes(desk: DeskState): {
  readonly desk: DeskState;
  readonly peeledItemIds: readonly string[];
} {
  const uncoveredSet = new Set(listFloatingItemIds(desk));
  const peeledItemIds: string[] = [];

  for (const item of desk.items) {
    if (item.stickyCovered && uncoveredSet.has(item.id)) {
      peeledItemIds.push(item.id);
    }
  }

  if (peeledItemIds.length === 0) {
    return { desk, peeledItemIds: [] };
  }

  const peeledSet = new Set(peeledItemIds);
  const nextItems = desk.items.map((item) =>
    peeledSet.has(item.id) ? { ...item, stickyCovered: false } : item,
  );
  return {
    desk: { ...desk, items: nextItems },
    peeledItemIds,
  };
}

function advanceSingleItemUrgency(
  item: DeskItem,
  isFloating: boolean,
  tickCountdown: boolean,
  activatedIds: string[],
  expiredIds: string[],
): DeskItem {
  const cur = item.urgentSteps;
  if (cur === undefined || cur === null) return item;

  if (cur < 0) {
    if (!isFloating) return item;
    activatedIds.push(item.id);
    return { ...item, urgentSteps: Math.abs(cur) };
  }

  if (!tickCountdown) return item;
  const next = cur - 1;
  if (next <= 0) {
    expiredIds.push(item.id);
    return { ...item, urgentSteps: null };
  }
  return { ...item, urgentSteps: next };
}

export function updateUrgentDeskItems(
  desk: DeskState,
  floatingIds: ReadonlySet<string>,
  tickCountdown: boolean,
): {
  readonly desk: DeskState;
  readonly activatedIds: readonly string[];
  readonly expiredIds: readonly string[];
} {
  const activatedIds: string[] = [];
  const expiredIds: string[] = [];
  let changed = false;

  const nextItems = desk.items.map((item) => {
    const updated = advanceSingleItemUrgency(
      item,
      floatingIds.has(item.id),
      tickCountdown,
      activatedIds,
      expiredIds,
    );
    if (updated !== item) changed = true;
    return updated;
  });

  return {
    desk: changed ? { ...desk, items: nextItems } : desk,
    activatedIds,
    expiredIds,
  };
}

export function decrementSleepingCats(desk: DeskState): {
  readonly desk: DeskState;
  readonly wokenCatIds: readonly string[];
} {
  const wokenCatIds: string[] = [];
  let changed = false;

  const nextObstacles = desk.obstacles.map((obs) => {
    if (obs.kind !== "sleeping_cat" || obs.remainingZzz <= 0) {
      return obs;
    }
    changed = true;
    const nextZzz = obs.remainingZzz - 1;
    if (nextZzz === 0) {
      wokenCatIds.push(obs.id);
    }
    return { ...obs, remainingZzz: nextZzz };
  });

  if (!changed) {
    return { desk, wokenCatIds: [] };
  }
  return {
    desk: { ...desk, obstacles: nextObstacles },
    wokenCatIds,
  };
}

export function shuffleDeskItems(desk: DeskState, seed: number): DeskState {
  if (desk.items.length <= 1) {
    return desk;
  }
  const prng = new SeededPRNG(seed >>> 0);
  const shuffledTypes = prng.shuffle(desk.items.map((item) => item.itemType));
  const nextItems: DeskItem[] = desk.items.map((item, idx) => ({
    ...item,
    itemType: shuffledTypes[idx] ?? item.itemType,
  }));
  return { ...desk, items: nextItems };
}

function findTrayMatchedMagnetTarget(
  tray: readonly TraySlot[],
  trayCounts: ReadonlyMap<ItemId, number>,
  deskCounts: ReadonlyMap<ItemId, number>,
  wantTray: 1 | 2,
): { readonly itemType: ItemId; readonly neededFromDesk: number } | null {
  const need = 3 - wantTray;
  const hit = tray.find(
    (s) =>
      (trayCounts.get(s.itemType) ?? 0) === wantTray && (deskCounts.get(s.itemType) ?? 0) >= need,
  );
  return hit ? { itemType: hit.itemType, neededFromDesk: need } : null;
}

function selectMagnetTargetType(
  desk: DeskState,
  tray: readonly TraySlot[],
): { readonly itemType: ItemId; readonly neededFromDesk: number } | null {
  const deskCounts = countTrayByType(desk.items.map((i) => i.itemType));
  const trayCounts = countTrayByType(tray.map((s) => s.itemType));

  const pairHit = findTrayMatchedMagnetTarget(tray, trayCounts, deskCounts, 2);
  if (pairHit) return pairHit;
  const singleHit = findTrayMatchedMagnetTarget(tray, trayCounts, deskCounts, 1);
  if (singleHit) return singleHit;

  for (const [itemType, count] of deskCounts.entries()) {
    if (count >= 3) return { itemType, neededFromDesk: 3 };
  }
  return null;
}

function scoreMagnetCandidate(item: DeskItem, floatingIds: ReadonlySet<string>): number {
  const urgScore = (item.urgentSteps ?? 0) > 0 ? 1000 : 0;
  const floatScore = floatingIds.has(item.id) ? 100 : 0;
  return urgScore + floatScore + item.layer;
}

export function extractMagnetTriplet(
  desk: DeskState,
  tray: readonly TraySlot[],
  floatingIds: ReadonlySet<string>,
): {
  readonly itemType: ItemId;
  readonly nextDesk: DeskState;
  readonly nextTray: readonly TraySlot[];
  readonly removedDeskItems: readonly DeskItem[];
} | null {
  const chosen = selectMagnetTargetType(desk, tray);
  if (!chosen) return null;

  const candidates = desk.items
    .filter((i) => i.itemType === chosen.itemType)
    .sort((a, b) => scoreMagnetCandidate(b, floatingIds) - scoreMagnetCandidate(a, floatingIds));

  const picked = candidates.slice(0, chosen.neededFromDesk);
  if (picked.length < chosen.neededFromDesk) return null;

  const pickedSet = new Set(picked.map((i) => i.id));
  let trayRemoveLeft = 3 - chosen.neededFromDesk;
  const nextTray = tray.filter((slot) => {
    if (slot.itemType === chosen.itemType && trayRemoveLeft > 0) {
      trayRemoveLeft -= 1;
      return false;
    }
    return true;
  });

  return {
    itemType: chosen.itemType,
    nextDesk: { ...desk, items: desk.items.filter((i) => !pickedSet.has(i.id)) },
    nextTray,
    removedDeskItems: picked,
  };
}

function groupUncoveredByType(
  desk: DeskState,
  floatingIds: ReadonlySet<string>,
): Map<ItemId, DeskItem[]> {
  const byType = new Map<ItemId, DeskItem[]>();
  for (const item of desk.items) {
    if (!floatingIds.has(item.id)) continue;
    const list = byType.get(item.itemType) ?? [];
    list.push(item);
    byType.set(item.itemType, list);
  }
  return byType;
}

function countTrayByType(trayTypes: readonly ItemId[]): Map<ItemId, number> {
  const counts = new Map<ItemId, number>();
  for (const itemType of trayTypes) {
    counts.set(itemType, (counts.get(itemType) ?? 0) + 1);
  }
  return counts;
}

function findTrayAssistedHint(
  byType: ReadonlyMap<ItemId, DeskItem[]>,
  trayCounts: ReadonlyMap<ItemId, number>,
): readonly string[] | null {
  for (const [itemType, list] of byType.entries()) {
    if ((trayCounts.get(itemType) ?? 0) >= 2 && list[0]) {
      return [list[0].id];
    }
  }
  for (const [itemType, list] of byType.entries()) {
    if ((trayCounts.get(itemType) ?? 0) === 1 && list.length >= 2) {
      return list.slice(0, 2).map((i) => i.id);
    }
  }
  return null;
}

function findSurfaceHint(
  desk: DeskState,
  floatingIds: ReadonlySet<string>,
  byType: ReadonlyMap<ItemId, DeskItem[]>,
  trayCounts: ReadonlyMap<ItemId, number>,
): readonly string[] {
  for (const list of byType.values()) {
    if (list.length >= 3) {
      return list.slice(0, 3).map((i) => i.id);
    }
  }
  for (const [itemType, list] of byType.entries()) {
    if ((trayCounts.get(itemType) ?? 0) === 1 && list[0]) {
      return [list[0].id];
    }
  }
  const topUncovered = desk.items
    .filter((i) => floatingIds.has(i.id))
    .sort((a, b) => b.layer - a.layer);
  return topUncovered[0] ? [topUncovered[0].id] : [];
}

export function findSmartHintItemIds(
  desk: DeskState,
  floatingIds: ReadonlySet<string>,
  trayTypes: readonly ItemId[],
): readonly string[] {
  const byType = groupUncoveredByType(desk, floatingIds);
  const trayCounts = countTrayByType(trayTypes);
  return (
    findTrayAssistedHint(byType, trayCounts) ??
    findSurfaceHint(desk, floatingIds, byType, trayCounts)
  );
}
