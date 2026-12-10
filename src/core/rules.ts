import type { DeskItem, DeskObstacle, DeskState, ItemId } from "../configs/types";
import { SeededPRNG } from "./prng/seeded-prng";

export interface PickEvaluation {
  readonly canPick: boolean;
  readonly blockerItemIds: readonly string[];
  readonly blockerObstacleIds: readonly string[];
}

export function doFootprintsOverlap(ax: number, ay: number, bx: number, by: number): boolean {
  return Math.abs(ax - bx) <= 1 && Math.abs(ay - by) <= 1;
}

export function isObstacleBlocking(obstacle: DeskObstacle): boolean {
  if (obstacle.kind === "napping_duck") {
    return obstacle.remainingZzz > 0;
  }
  return true;
}

function isBoardItemCoveredByBoardOther(other: DeskItem, target: DeskItem): boolean {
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

export function isOtherItemCoveringTarget(other: DeskItem, target: DeskItem): boolean {
  if (other.id === target.id || target.zone === "hold") {
    return false;
  }
  if (target.zone === "stack") {
    return (
      other.zone === "stack" &&
      other.stackSide === target.stackSide &&
      (other.stackIndex ?? 0) > (target.stackIndex ?? 0)
    );
  }
  return other.zone === "board" && isBoardItemCoveredByBoardOther(other, target);
}

function collectBlockingObstacleIds(
  obstacles: readonly DeskObstacle[],
  target: DeskItem,
): string[] {
  if (target.zone !== "board") return [];
  const ids: string[] = [];
  for (const obs of obstacles) {
    if (
      obs.layer > target.layer &&
      isObstacleBlocking(obs) &&
      doFootprintsOverlap(obs.hx, obs.hy, target.hx, target.hy)
    ) {
      ids.push(obs.id);
    }
  }
  return ids;
}

export function evaluateItemPick(desk: DeskState, itemId: string): PickEvaluation {
  const target = desk.items.find((item) => item.id === itemId);
  if (!target) {
    return { canPick: false, blockerItemIds: [], blockerObstacleIds: [] };
  }

  const blockerItemIds = desk.items
    .filter((other) => isOtherItemCoveringTarget(other, target))
    .map((other) => other.id);
  const blockerObstacleIds = collectBlockingObstacleIds(desk.obstacles, target);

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

export function decrementNappingDucks(desk: DeskState): {
  readonly desk: DeskState;
  readonly wokenDuckIds: readonly string[];
} {
  const wokenDuckIds: string[] = [];
  let changed = false;

  const nextObstacles = desk.obstacles.map((obs) => {
    if (obs.kind !== "napping_duck" || obs.remainingZzz <= 0) {
      return obs;
    }
    changed = true;
    const nextZzz = obs.remainingZzz - 1;
    if (nextZzz === 0) {
      wokenDuckIds.push(obs.id);
    }
    return { ...obs, remainingZzz: nextZzz };
  });

  if (!changed) {
    return { desk, wokenDuckIds: [] };
  }
  return {
    desk: { ...desk, obstacles: nextObstacles },
    wokenDuckIds,
  };
}

export function shufflePlayfieldItems(desk: DeskState, seed: number): DeskState {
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

export const shuffleDeskItems = shufflePlayfieldItems;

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
    .sort((a, b) => b.zIndex - a.zIndex);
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
