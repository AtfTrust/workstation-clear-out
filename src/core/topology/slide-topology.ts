import type { ItemCategoryId, SlideDirection } from "../../configs/types";

export interface BoardTile {
  readonly id: string;
  readonly itemType: ItemCategoryId;
  readonly layer: number;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly direction: SlideDirection;
}

export type SlideBlockReason = "CLEAR" | "OCCLUDED_UPPER" | "BLOCKED_RAY" | "NOT_FOUND";

export interface SlideCheckResult {
  readonly canSlide: boolean;
  readonly reason: SlideBlockReason;
  readonly blockerIds: readonly string[];
  readonly clearancePx: number;
}

export interface BoardBounds {
  readonly width: number;
  readonly height: number;
}

const OVERLAP_EPSILON = 4;

function intervalOverlap(aStart: number, aSize: number, bStart: number, bSize: number): number {
  return Math.min(aStart + aSize, bStart + bSize) - Math.max(aStart, bStart);
}

function isOccludedByUpper(target: BoardTile, other: BoardTile): boolean {
  if (other.layer <= target.layer || other.id === target.id) {
    return false;
  }
  const ox = intervalOverlap(target.x, target.width, other.x, other.width);
  const oy = intervalOverlap(target.y, target.height, other.y, other.height);
  return ox > OVERLAP_EPSILON && oy > OVERLAP_EPSILON;
}

function rayDistanceIfBlocking(target: BoardTile, other: BoardTile): number | null {
  if (other.layer !== target.layer || other.id === target.id) {
    return null;
  }
  const ox = intervalOverlap(target.x, target.width, other.x, other.width);
  const oy = intervalOverlap(target.y, target.height, other.y, other.height);

  if (target.direction === "UP" && ox > OVERLAP_EPSILON) {
    const gap = target.y - (other.y + other.height);
    return gap >= -OVERLAP_EPSILON ? Math.max(0, gap) : null;
  }
  if (target.direction === "DOWN" && ox > OVERLAP_EPSILON) {
    const gap = other.y - (target.y + target.height);
    return gap >= -OVERLAP_EPSILON ? Math.max(0, gap) : null;
  }
  if (target.direction === "LEFT" && oy > OVERLAP_EPSILON) {
    const gap = target.x - (other.x + other.width);
    return gap >= -OVERLAP_EPSILON ? Math.max(0, gap) : null;
  }
  if (target.direction === "RIGHT" && oy > OVERLAP_EPSILON) {
    const gap = other.x - (target.x + target.width);
    return gap >= -OVERLAP_EPSILON ? Math.max(0, gap) : null;
  }
  return null;
}

function computeExitDistance(target: BoardTile, bounds: BoardBounds): number {
  switch (target.direction) {
    case "UP":
      return Math.max(0, target.y + target.height);
    case "DOWN":
      return Math.max(0, bounds.height - target.y);
    case "LEFT":
      return Math.max(0, target.x + target.width);
    case "RIGHT":
      return Math.max(0, bounds.width - target.x);
  }
}

export function evaluateTileSlide(
  tileId: string,
  activeTiles: readonly BoardTile[],
  bounds: BoardBounds
): SlideCheckResult {
  const target = activeTiles.find((item) => item.id === tileId);
  if (!target) {
    return { canSlide: false, reason: "NOT_FOUND", blockerIds: [], clearancePx: 0 };
  }

  const upperBlockers = activeTiles
    .filter((other) => isOccludedByUpper(target, other))
    .map((other) => other.id);

  if (upperBlockers.length > 0) {
    return { canSlide: false, reason: "OCCLUDED_UPPER", blockerIds: upperBlockers, clearancePx: 0 };
  }

  const rayBlockers: Array<Readonly<Record<"id", string>> & Readonly<Record<"gap", number>>> = [];
  for (const other of activeTiles) {
    const gap = rayDistanceIfBlocking(target, other);
    if (gap !== null) {
      rayBlockers.push({ id: other.id, gap });
    }
  }

  if (rayBlockers.length > 0) {
    rayBlockers.sort((a, b) => a.gap - b.gap);
    const nearest = rayBlockers[0];
    return {
      canSlide: false,
      reason: "BLOCKED_RAY",
      blockerIds: rayBlockers.map((entry) => entry.id),
      clearancePx: nearest ? nearest.gap : 0
    };
  }

  return {
    canSlide: true,
    reason: "CLEAR",
    blockerIds: [],
    clearancePx: computeExitDistance(target, bounds)
  };
}

export function listSlidableTiles(
  activeTiles: readonly BoardTile[],
  bounds: BoardBounds
): BoardTile[] {
  return activeTiles.filter((tile) => evaluateTileSlide(tile.id, activeTiles, bounds).canSlide);
}
