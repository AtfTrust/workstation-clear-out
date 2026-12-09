import type {
  AsciiLevelConfig,
  DeskItem,
  DeskObstacle,
  DeskState,
  ItemId,
  SlideDirection,
} from "../configs/types";

const DIR_BY_CHAR: Readonly<Record<string, SlideDirection>> = {
  "^": "UP",
  v: "DOWN",
  "<": "LEFT",
  ">": "RIGHT",
};

function computeCellJitter(
  col: number,
  row: number,
  salt: number,
): {
  readonly angleDeg: number;
  readonly dx: number;
  readonly dy: number;
} {
  const h1 = ((col * 73856093) ^ (row * 19349663) ^ (salt * 83492791)) >>> 0;
  const h2 = ((h1 * 1664525 + 1013904223) >>> 0) % 1000;
  const h3 = ((h2 * 22695477 + 1) >>> 0) % 1000;
  const angleDeg = ((h1 % 1000) / 500 - 1) * 2.4;
  const dx = (h2 / 500 - 1) * 1.6;
  const dy = (h3 / 500 - 1) * 1.6;
  return {
    angleDeg: Math.round(angleDeg * 100) / 100,
    dx: Math.round(dx * 100) / 100,
    dy: Math.round(dy * 100) / 100,
  };
}

function parseObstacleToken(token: string, col: number, row: number): DeskObstacle | null {
  if (token === "#") {
    return { id: `obs_${col}_${row}`, kind: "monitor", col, row, remainingZzz: 0 };
  }
  if (token === "@") {
    return { id: `obs_${col}_${row}`, kind: "coaster", col, row, remainingZzz: 0 };
  }
  if (token.startsWith("Z") && token.length === 2) {
    const zzz = Number.parseInt(token.slice(1), 10);
    if (Number.isFinite(zzz) && zzz >= 1 && zzz <= 9) {
      return { id: `cat_${col}_${row}`, kind: "sleeping_cat", col, row, remainingZzz: zzz };
    }
  }
  return null;
}

function parseItemToken(
  token: string,
  col: number,
  row: number,
  legend: Readonly<Record<string, ItemId>>,
  salt: number,
): DeskItem {
  const stickyCovered = token.endsWith("?");
  const core = stickyCovered ? token.slice(0, -1) : token;
  const key = core.slice(0, 1);
  const dirChar = core.slice(1);
  const itemType = legend[key];
  const direction = DIR_BY_CHAR[dirChar];

  if (!itemType || !direction) {
    throw new Error(`Invalid level token "${token}" at (${col}, ${row})`);
  }

  const jitter = computeCellJitter(col, row, salt);
  return {
    id: `item_${col}_${row}`,
    itemType,
    col,
    row,
    direction,
    stickyCovered,
    jitterAngleDeg: jitter.angleDeg,
    jitterX: jitter.dx,
    jitterY: jitter.dy,
  };
}

export function parseAsciiLevel(config: AsciiLevelConfig): DeskState {
  if (config.layout.length !== config.rows) {
    throw new Error(
      `Level ${config.id}: expected ${config.rows} rows, got ${config.layout.length}`,
    );
  }

  const items: DeskItem[] = [];
  const obstacles: DeskObstacle[] = [];
  const salt = config.index >= 0 ? config.index + 17 : 91;

  for (let row = 0; row < config.rows; row += 1) {
    const line = config.layout[row];
    const tokens = (line ?? "").trim().split(/\s+/).filter(Boolean);
    if (tokens.length !== config.cols) {
      throw new Error(
        `Level ${config.id} row ${row}: expected ${config.cols} cols, got ${tokens.length}`,
      );
    }
    parseRowTokens(tokens, row, config.legend, salt, items, obstacles);
  }

  validateItemTriplets(config.id, items);
  return { cols: config.cols, rows: config.rows, items, obstacles };
}

function parseRowTokens(
  tokens: readonly string[],
  row: number,
  legend: Readonly<Record<string, ItemId>>,
  salt: number,
  items: DeskItem[],
  obstacles: DeskObstacle[],
): void {
  for (let col = 0; col < tokens.length; col += 1) {
    const token = tokens[col] ?? ".";
    if (token === ".") continue;
    const obs = parseObstacleToken(token, col, row);
    if (obs) {
      obstacles.push(obs);
      continue;
    }
    items.push(parseItemToken(token, col, row, legend, salt));
  }
}

function validateItemTriplets(levelId: string, items: readonly DeskItem[]): void {
  if (items.length === 0 || items.length % 3 !== 0) {
    throw new Error(
      `Level ${levelId}: item count ${items.length} must be a positive multiple of 3`,
    );
  }
  const counts = new Map<ItemId, number>();
  for (const item of items) {
    counts.set(item.itemType, (counts.get(item.itemType) ?? 0) + 1);
  }
  for (const [itemType, count] of counts.entries()) {
    if (count % 3 !== 0) {
      throw new Error(`Level ${levelId}: item "${itemType}" count ${count} is not a multiple of 3`);
    }
  }
}
