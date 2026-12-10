import type { DeskItem, DeskState, ItemId } from "../configs/types";
import type { TraySlot } from "../core/tray/tray-machine";

const ONBOARDING_STAGE_LIMIT = 3;
const ONBOARDING_IDLE_HINT_MS = 2200;
const STANDARD_IDLE_HINT_MS = 5000;

function countTrayByType(tray: readonly TraySlot[]): Map<ItemId, number> {
  const counts = new Map<ItemId, number>();
  for (const slot of tray) {
    counts.set(slot.itemType, (counts.get(slot.itemType) ?? 0) + 1);
  }
  return counts;
}

function listPickableItems(desk: DeskState, floatingIds: ReadonlySet<string>): DeskItem[] {
  return desk.items.filter((item) => floatingIds.has(item.id));
}

const ZONE_PRIORITY_SCORE: Readonly<Record<DeskItem["zone"], number>> = {
  hold: 40,
  board: 20,
  stack: 10,
};

function scoreTrayMatchCount(inTray: number): number {
  if (inTray >= 2) return 1000;
  return inTray === 1 ? 500 : 0;
}

function scoreFieldMatchCount(onField: number): number {
  if (onField >= 3) return 250;
  return onField === 2 ? 90 : 0;
}

function scoreCandidateItem(
  item: DeskItem,
  trayCounts: ReadonlyMap<ItemId, number>,
  pickableCounts: ReadonlyMap<ItemId, number>,
): number {
  const inTray = trayCounts.get(item.itemType) ?? 0;
  const onField = pickableCounts.get(item.itemType) ?? 0;
  return (
    scoreTrayMatchCount(inTray) +
    scoreFieldMatchCount(onField) +
    ZONE_PRIORITY_SCORE[item.zone] +
    item.layer * 3
  );
}

export function selectSmartHintItemId(
  desk: DeskState,
  floatingIds: ReadonlySet<string>,
  tray: readonly TraySlot[],
): string | null {
  const pickable = listPickableItems(desk, floatingIds);
  if (pickable.length === 0) return null;

  const trayCounts = countTrayByType(tray);
  const pickableCounts = new Map<ItemId, number>();
  for (const item of pickable) {
    pickableCounts.set(item.itemType, (pickableCounts.get(item.itemType) ?? 0) + 1);
  }

  let bestItem: DeskItem | null = null;
  let bestScore = -1;
  for (const item of pickable) {
    const score = scoreCandidateItem(item, trayCounts, pickableCounts);
    if (score > bestScore) {
      bestScore = score;
      bestItem = item;
    }
  }
  return bestItem?.id ?? null;
}

export class TutorialDirector {
  private idleElapsedMs = 0;
  private highlightedItemId: string | null = null;

  public resetActivity(): void {
    this.idleElapsedMs = 0;
    this.highlightedItemId = null;
  }

  public getHighlightedItemId(): string | null {
    return this.highlightedItemId;
  }

  public tick(
    deltaMs: number,
    stageNumber: number,
    isPlayingIdle: boolean,
    desk: DeskState,
    floatingIds: ReadonlySet<string>,
    tray: readonly TraySlot[],
  ): string | null {
    if (!isPlayingIdle) {
      this.resetActivity();
      return null;
    }

    this.idleElapsedMs += Math.max(0, deltaMs);
    const thresholdMs =
      stageNumber > 0 && stageNumber <= ONBOARDING_STAGE_LIMIT
        ? ONBOARDING_IDLE_HINT_MS
        : STANDARD_IDLE_HINT_MS;

    if (this.idleElapsedMs < thresholdMs) {
      return null;
    }

    if (this.highlightedItemId && floatingIds.has(this.highlightedItemId)) {
      return this.highlightedItemId;
    }

    this.highlightedItemId = selectSmartHintItemId(desk, floatingIds, tray);
    return this.highlightedItemId;
  }
}
