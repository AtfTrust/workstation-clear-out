import { COZY_TOKENS } from "../configs/theme-tokens";
import type {
  AsciiLevelConfig,
  AsciiSideStacksConfig,
  AsciiWaveConfig,
  DeskItem,
  DeskObstacle,
  DeskState,
  ItemId,
  StackSide,
} from "../configs/types";

interface BoardCoordOrigin {
  readonly x0: number;
  readonly y0: number;
}

function computeBoardOrigin(cols: number, rows: number): BoardCoordOrigin {
  const bTokens = COZY_TOKENS.layout390x844.match3.board;
  const tileH = COZY_TOKENS.layout390x844.match3.tile.height;
  const spanH = (rows - 1) * bTokens.rowPitchPx + tileH;
  const cy = bTokens.top + spanH / 2;
  return {
    x0: bTokens.centerX - (cols * bTokens.colPitchPx - 2) / 2,
    y0: cy - spanH / 2,
  };
}

function computeBoardTilePosition(
  origin: BoardCoordOrigin,
  hx: number,
  hy: number,
  layer: number,
  folderDepth = 0,
): { readonly x: number; readonly y: number; readonly zIndex: number } {
  const bTokens = COZY_TOKENS.layout390x844.match3.board;
  return {
    x: origin.x0 + hx * bTokens.halfGridX,
    y: origin.y0 + hy * bTokens.halfGridY - layer * bTokens.layerLiftPx,
    zIndex: 10 + layer * 20 + Math.floor(hy / 2) + folderDepth * 0.1,
  };
}

function computeCellJitter(
  hx: number,
  hy: number,
  layer: number,
  salt: number,
): {
  readonly angleDeg: number;
  readonly dx: number;
  readonly dy: number;
} {
  const h1 = ((hx * 73856093) ^ (hy * 19349663) ^ ((layer + salt) * 83492791)) >>> 0;
  const h2 = ((h1 * 1664525 + 1013904223) >>> 0) % 1000;
  const h3 = ((h2 * 22695477 + 1) >>> 0) % 1000;
  const angleDeg = ((h1 % 1000) / 500 - 1) * 1.4;
  const dx = (h2 / 500 - 1) * 0.9;
  const dy = (h3 / 500 - 1) * 0.9;
  return {
    angleDeg: Math.round(angleDeg * 100) / 100,
    dx: Math.round(dx * 100) / 100,
    dy: Math.round(dy * 100) / 100,
  };
}

function parseObstacleToken(
  token: string,
  hx: number,
  hy: number,
  layer: number,
  origin: BoardCoordOrigin,
): DeskObstacle | null {
  const pos = computeBoardTilePosition(origin, hx, hy, layer, 0.5);
  if (token === "#") {
    return {
      id: `obs_${layer}_${hx}_${hy}`,
      kind: "tray_rack",
      hx,
      hy,
      layer,
      remainingZzz: 0,
      x: pos.x,
      y: pos.y,
      zIndex: pos.zIndex,
    };
  }
  if (token === "@") {
    return {
      id: `obs_${layer}_${hx}_${hy}`,
      kind: "coaster",
      hx,
      hy,
      layer,
      remainingZzz: 0,
      x: pos.x,
      y: pos.y,
      zIndex: pos.zIndex,
    };
  }
  if (token.startsWith("Z") && token.length === 2) {
    const zzz = Number.parseInt(token.slice(1), 10);
    if (Number.isFinite(zzz) && zzz >= 1 && zzz <= 9) {
      return {
        id: `duck_${layer}_${hx}_${hy}`,
        kind: "napping_duck",
        hx,
        hy,
        layer,
        remainingZzz: zzz,
        x: pos.x,
        y: pos.y,
        zIndex: pos.zIndex,
      };
    }
  }
  return null;
}

function parseFolderStackToken(
  token: string,
  hx: number,
  hy: number,
  layer: number,
  origin: BoardCoordOrigin,
  legend: Readonly<Record<string, ItemId>>,
  salt: number,
  waveTag: string,
): DeskItem[] {
  const keys = token.split("+");
  const total = keys.length;
  const jitter = computeCellJitter(hx, hy, layer, salt);
  const out: DeskItem[] = [];

  for (let idx = 0; idx < total; idx += 1) {
    const rawKey = keys[idx] ?? "";
    const itemType = rawKey.length === 1 ? legend[rawKey] : undefined;
    if (!itemType) {
      throw new Error(`Invalid stacked bento token "${token}" at layer ${layer} (${hx}, ${hy})`);
    }
    const depth = total - 1 - idx;
    const pos = computeBoardTilePosition(origin, hx, hy, layer, depth);
    out.push({
      id: `${waveTag}item_${layer}_${hx}_${hy}_f${depth}`,
      itemType,
      zone: "board",
      x: pos.x,
      y: pos.y,
      zIndex: pos.zIndex,
      hx,
      hy,
      layer,
      stickyCovered: false,
      folderDepth: depth,
      folderTotal: total,
      jitterAngleDeg: jitter.angleDeg * 0.4,
      jitterX: jitter.dx * 0.4,
      jitterY: jitter.dy * 0.4,
    });
  }
  return out;
}

function resolveLegendToken(
  token: string,
  legend: Readonly<Record<string, ItemId>>,
  contextLabel: string,
): { readonly itemType: ItemId; readonly stickyCovered: boolean } {
  const stickyCovered = token.endsWith("?");
  const key = stickyCovered ? token.slice(0, -1) : token;
  const itemType = key.length === 1 ? legend[key] : undefined;
  if (!itemType) {
    throw new Error(`Invalid level token "${token}" at ${contextLabel}`);
  }
  return { itemType, stickyCovered };
}

function parseSingleBoardToken(
  token: string,
  hx: number,
  hy: number,
  layer: number,
  origin: BoardCoordOrigin,
  legend: Readonly<Record<string, ItemId>>,
  salt: number,
  waveTag: string,
): DeskItem {
  const { itemType, stickyCovered } = resolveLegendToken(
    token,
    legend,
    `layer ${layer} (${hx}, ${hy})`,
  );
  const pos = computeBoardTilePosition(origin, hx, hy, layer, 0);
  const jitter = computeCellJitter(hx, hy, layer, salt);
  return {
    id: `${waveTag}item_${layer}_${hx}_${hy}`,
    itemType,
    zone: "board",
    x: pos.x,
    y: pos.y,
    zIndex: pos.zIndex,
    hx,
    hy,
    layer,
    stickyCovered,
    folderDepth: 0,
    folderTotal: 1,
    jitterAngleDeg: jitter.angleDeg,
    jitterX: jitter.dx,
    jitterY: jitter.dy,
  };
}

function parseLayerRow(
  tokens: readonly string[],
  row: number,
  layer: number,
  origin: BoardCoordOrigin,
  legend: Readonly<Record<string, ItemId>>,
  salt: number,
  waveTag: string,
  items: DeskItem[],
  obstacles: DeskObstacle[],
): void {
  const oddOffset = layer % 2 === 1 ? 1 : 0;
  const hy = row * 2 + oddOffset;

  for (let col = 0; col < tokens.length; col += 1) {
    const token = tokens[col] ?? ".";
    if (token === ".") continue;
    const hx = col * 2 + oddOffset;
    const obs = parseObstacleToken(token, hx, hy, layer, origin);
    if (obs) {
      obstacles.push(obs);
    } else if (token.includes("+")) {
      items.push(...parseFolderStackToken(token, hx, hy, layer, origin, legend, salt, waveTag));
    } else {
      items.push(parseSingleBoardToken(token, hx, hy, layer, origin, legend, salt, waveTag));
    }
  }
}

function parseSingleLayer(
  levelId: string,
  layerLines: readonly string[],
  layer: number,
  baseCols: number,
  baseRows: number,
  origin: BoardCoordOrigin,
  legend: Readonly<Record<string, ItemId>>,
  salt: number,
  waveTag: string,
  items: DeskItem[],
  obstacles: DeskObstacle[],
): void {
  const isOdd = layer % 2 === 1;
  const expectedCols = isOdd ? baseCols - 1 : baseCols;
  const expectedRows = isOdd ? baseRows - 1 : baseRows;

  if (layerLines.length !== expectedRows) {
    throw new Error(
      `Level ${levelId} layer ${layer}: expected ${expectedRows} rows, got ${layerLines.length}`,
    );
  }

  for (let row = 0; row < expectedRows; row += 1) {
    const line = layerLines[row] ?? "";
    const tokens = line.trim().split(/\s+/).filter(Boolean);
    if (tokens.length !== expectedCols) {
      throw new Error(
        `Level ${levelId} layer ${layer} row ${row}: expected ${expectedCols} cols, got ${tokens.length}`,
      );
    }
    parseLayerRow(tokens, row, layer, origin, legend, salt, waveTag, items, obstacles);
  }
}

function collectRemainderPaddingKeys(
  boardItems: readonly DeskItem[],
  entries: ReadonlyArray<readonly [string, ItemId]>,
  firstKey: string,
): string[] {
  const keyByItem = new Map<ItemId, string>();
  for (const [k, itemId] of entries) {
    if (!keyByItem.has(itemId)) keyByItem.set(itemId, k);
  }
  const counts = new Map<ItemId, number>();
  for (const item of boardItems) {
    counts.set(item.itemType, (counts.get(item.itemType) ?? 0) + 1);
  }
  const pool: string[] = [];
  for (const [itemId, count] of counts.entries()) {
    const rem = (3 - (count % 3)) % 3;
    const key = keyByItem.get(itemId) ?? firstKey;
    for (let r = 0; r < rem; r += 1) pool.push(key);
  }
  return pool;
}

function synthesizeFallbackSideStacks(
  boardItems: readonly DeskItem[],
  sideStackCount: number,
  legend: Readonly<Record<string, ItemId>>,
): AsciiSideStacksConfig {
  const totalNeeded = sideStackCount * 2;
  const entries = Object.entries(legend);
  const firstKey = entries[0]?.[0] ?? "A";
  const pool = collectRemainderPaddingKeys(boardItems, entries, firstKey);

  let cycleIdx = 0;
  while (pool.length < totalNeeded) {
    const key = entries[cycleIdx % Math.max(1, entries.length)]?.[0] ?? firstKey;
    pool.push(key, key, key);
    cycleIdx += 1;
  }

  const trimmed = pool.slice(0, totalNeeded);
  return {
    left: trimmed.slice(0, sideStackCount),
    right: trimmed.slice(sideStackCount, totalNeeded),
  };
}

function createSideStackItem(
  token: string,
  side: StackSide,
  stackIndex: number,
  legend: Readonly<Record<string, ItemId>>,
  waveTag: string,
): DeskItem {
  const stackSpec = COZY_TOKENS.layout390x844.match3.stack;
  const tag = side === "left" ? "L" : "R";
  const { itemType, stickyCovered } = resolveLegendToken(
    token,
    legend,
    `sideStack ${side}[${stackIndex}]`,
  );
  const x =
    side === "left"
      ? stackSpec.leftStartX + stackIndex * stackSpec.stepX
      : stackSpec.rightStartX - stackIndex * stackSpec.stepX;

  return {
    id: `${waveTag}stack_${tag}_${stackIndex}`,
    itemType,
    zone: "stack",
    stackSide: side,
    stackIndex,
    x,
    y: stackSpec.y,
    zIndex: 100 + stackIndex,
    hx: -10,
    hy: -10,
    layer: stackIndex,
    stickyCovered,
    folderDepth: 0,
    folderTotal: 1,
    jitterAngleDeg: 0,
    jitterX: 0,
    jitterY: 0,
  };
}

function validateSideStackLengths(
  levelId: string,
  stacks: AsciiSideStacksConfig,
  expectedCount: number | undefined,
): void {
  if (
    expectedCount !== undefined &&
    (stacks.left.length !== expectedCount || stacks.right.length !== expectedCount)
  ) {
    throw new Error(
      `Level ${levelId}: sideStacks length (${stacks.left.length}/${stacks.right.length}) must match sideStackCount ${expectedCount}`,
    );
  }
  if (stacks.left.length !== stacks.right.length) {
    throw new Error(`Level ${levelId}: left/right sideStacks must have equal length`);
  }
}

function appendSideStackItems(
  levelId: string,
  wave: AsciiWaveConfig,
  waveTag: string,
  items: DeskItem[],
): void {
  const count = wave.sideStackCount ?? (wave.sideStacks ? wave.sideStacks.left.length : 0);
  if (count <= 0 && !wave.sideStacks) return;

  const stacks =
    wave.sideStacks ?? synthesizeFallbackSideStacks(items, Math.max(0, count), wave.legend);
  validateSideStackLengths(levelId, stacks, wave.sideStackCount);

  for (let i = 0; i < stacks.left.length; i += 1) {
    items.push(createSideStackItem(stacks.left[i] ?? "", "left", i, wave.legend, waveTag));
    items.push(createSideStackItem(stacks.right[i] ?? "", "right", i, wave.legend, waveTag));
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

function extractPrimaryWaveConfig(config: AsciiLevelConfig): AsciiWaveConfig {
  return {
    layers: config.layers,
    legend: config.legend,
    ...(config.sideStackCount !== undefined ? { sideStackCount: config.sideStackCount } : {}),
    ...(config.sideStacks !== undefined ? { sideStacks: config.sideStacks } : {}),
  };
}

export function parseWaveDesk(
  levelId: string,
  cols: number,
  rows: number,
  wave: AsciiWaveConfig,
  salt: number,
  waveIndex = 0,
): DeskState {
  if (wave.layers.length === 0) {
    throw new Error(`Level ${levelId}: must define at least 1 layer`);
  }

  const origin = computeBoardOrigin(cols, rows);
  const items: DeskItem[] = [];
  const obstacles: DeskObstacle[] = [];
  const waveTag = waveIndex > 0 ? `w${waveIndex}_` : "";

  for (let layer = 0; layer < wave.layers.length; layer += 1) {
    const layerLines = wave.layers[layer] ?? [];
    parseSingleLayer(
      levelId,
      layerLines,
      layer,
      cols,
      rows,
      origin,
      wave.legend,
      salt + waveIndex * 31,
      waveTag,
      items,
      obstacles,
    );
  }

  appendSideStackItems(levelId, wave, waveTag, items);
  validateItemTriplets(levelId, items);

  return {
    cols,
    rows,
    maxLayer: wave.layers.length - 1,
    items,
    obstacles,
  };
}

export function parseAsciiLevel(config: AsciiLevelConfig, waveIndex = 0): DeskState {
  const salt = config.index >= 0 ? config.index + 17 : 91;
  if (waveIndex === 0) {
    const firstDesk = parseWaveDesk(
      config.id,
      config.cols,
      config.rows,
      extractPrimaryWaveConfig(config),
      salt,
      0,
    );
    if (config.extraWaves) {
      config.extraWaves.forEach((w, idx) => {
        parseWaveDesk(`${config.id}#wave${idx + 2}`, config.cols, config.rows, w, salt, idx + 1);
      });
    }
    return firstDesk;
  }

  const targetWave = config.extraWaves?.[waveIndex - 1];
  if (!targetWave) {
    throw new Error(`Level ${config.id}: missing extra wave ${waveIndex}`);
  }
  return parseWaveDesk(config.id, config.cols, config.rows, targetWave, salt, waveIndex);
}

export function countAllWaveItems(config: AsciiLevelConfig): number {
  let total = parseWaveDesk(
    config.id,
    config.cols,
    config.rows,
    extractPrimaryWaveConfig(config),
    17,
    0,
  ).items.length;
  if (config.extraWaves) {
    config.extraWaves.forEach((w, idx) => {
      total += parseWaveDesk(config.id, config.cols, config.rows, w, 17, idx + 1).items.length;
    });
  }
  return total;
}
