import type { DeskObstacle, DeskState, SlideDirection } from "../configs/types";

export interface GridPoint {
  readonly col: number;
  readonly row: number;
}

export interface SlideEvaluation {
  readonly canSlide: boolean;
  readonly rayCells: readonly GridPoint[];
  readonly freeSteps: number;
  readonly blockerItemId: string | null;
  readonly blockerObstacleId: string | null;
  readonly blockerCell: GridPoint | null;
}

const DIR_DELTA: Readonly<Record<SlideDirection, GridPoint>> = {
  UP: { col: 0, row: -1 },
  DOWN: { col: 0, row: 1 },
  LEFT: { col: -1, row: 0 },
  RIGHT: { col: 1, row: 0 },
};

export function isObstacleBlocking(obstacle: DeskObstacle): boolean {
  if (obstacle.kind === "sleeping_cat") {
    return obstacle.remainingZzz > 0;
  }
  return true;
}

function findOccupantAt(
  desk: DeskState,
  col: number,
  row: number,
): { readonly itemId: string | null; readonly obstacleId: string | null } | null {
  for (const item of desk.items) {
    if (item.col === col && item.row === row) {
      return { itemId: item.id, obstacleId: null };
    }
  }
  for (const obs of desk.obstacles) {
    if (obs.col === col && obs.row === row && isObstacleBlocking(obs)) {
      return { itemId: null, obstacleId: obs.id };
    }
  }
  return null;
}

export function evaluateItemSlide(desk: DeskState, itemId: string): SlideEvaluation {
  const target = desk.items.find((item) => item.id === itemId);
  if (!target) {
    return {
      canSlide: false,
      rayCells: [],
      freeSteps: 0,
      blockerItemId: null,
      blockerObstacleId: null,
      blockerCell: null,
    };
  }

  const delta = DIR_DELTA[target.direction];
  const rayCells: GridPoint[] = [];
  let col = target.col + delta.col;
  let row = target.row + delta.row;

  while (col >= 0 && col < desk.cols && row >= 0 && row < desk.rows) {
    const occupant = findOccupantAt(desk, col, row);
    if (occupant) {
      return {
        canSlide: false,
        rayCells,
        freeSteps: rayCells.length,
        blockerItemId: occupant.itemId,
        blockerObstacleId: occupant.obstacleId,
        blockerCell: { col, row },
      };
    }
    rayCells.push({ col, row });
    col += delta.col;
    row += delta.row;
  }

  return {
    canSlide: true,
    rayCells,
    freeSteps: rayCells.length + 1,
    blockerItemId: null,
    blockerObstacleId: null,
    blockerCell: null,
  };
}

export function listFloatingItemIds(desk: DeskState): string[] {
  const floating: string[] = [];
  for (const item of desk.items) {
    if (evaluateItemSlide(desk, item.id).canSlide) {
      floating.push(item.id);
    }
  }
  return floating;
}

export function revealFloatingStickyNotes(desk: DeskState): {
  readonly desk: DeskState;
  readonly peeledItemIds: readonly string[];
} {
  const floatingSet = new Set(listFloatingItemIds(desk));
  const peeledItemIds: string[] = [];

  for (const item of desk.items) {
    if (item.stickyCovered && floatingSet.has(item.id)) {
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
