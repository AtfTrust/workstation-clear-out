import type {
  AsciiLevelConfig,
  AsciiWaveConfig,
  DeskItem,
  DeskObstacle,
  DeskState,
  ItemId,
} from "../configs/types";

const DEFAULT_URGENT_STEPS = 8;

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
): DeskObstacle | null {
  if (token === "#") {
    return { id: `obs_${layer}_${hx}_${hy}`, kind: "monitor", hx, hy, layer, remainingZzz: 0 };
  }
  if (token === "@") {
    return { id: `obs_${layer}_${hx}_${hy}`, kind: "coaster", hx, hy, layer, remainingZzz: 0 };
  }
  if (token.startsWith("Z") && token.length === 2) {
    const zzz = Number.parseInt(token.slice(1), 10);
    if (Number.isFinite(zzz) && zzz >= 1 && zzz <= 9) {
      return {
        id: `cat_${layer}_${hx}_${hy}`,
        kind: "sleeping_cat",
        hx,
        hy,
        layer,
        remainingZzz: zzz,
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
      throw new Error(`Invalid folder token "${token}" at layer ${layer} (${hx}, ${hy})`);
    }
    const depth = total - 1 - idx;
    out.push({
      id: `${waveTag}item_${layer}_${hx}_${hy}_f${depth}`,
      itemType,
      hx,
      hy,
      layer,
      stickyCovered: false,
      folderDepth: depth,
      folderTotal: total,
      urgentSteps: null,
      jitterAngleDeg: jitter.angleDeg * 0.4,
      jitterX: jitter.dx * 0.4,
      jitterY: jitter.dy * 0.4,
    });
  }
  return out;
}

function parseSingleItemToken(
  token: string,
  hx: number,
  hy: number,
  layer: number,
  legend: Readonly<Record<string, ItemId>>,
  salt: number,
  waveTag: string,
): DeskItem {
  const stickyCovered = token.endsWith("?");
  const isUrgent = token.endsWith("!");
  const key = stickyCovered || isUrgent ? token.slice(0, -1) : token;
  const itemType = key.length === 1 ? legend[key] : undefined;

  if (!itemType) {
    throw new Error(`Invalid level token "${token}" at layer ${layer} (${hx}, ${hy})`);
  }

  const jitter = computeCellJitter(hx, hy, layer, salt);
  return {
    id: `${waveTag}item_${layer}_${hx}_${hy}`,
    itemType,
    hx,
    hy,
    layer,
    stickyCovered,
    folderDepth: 0,
    folderTotal: 1,
    urgentSteps: isUrgent ? -DEFAULT_URGENT_STEPS : null,
    jitterAngleDeg: jitter.angleDeg,
    jitterX: jitter.dx,
    jitterY: jitter.dy,
  };
}

function parseLayerRow(
  tokens: readonly string[],
  row: number,
  layer: number,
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
    const obs = parseObstacleToken(token, hx, hy, layer);
    if (obs) {
      obstacles.push(obs);
    } else if (token.includes("+")) {
      items.push(...parseFolderStackToken(token, hx, hy, layer, legend, salt, waveTag));
    } else {
      items.push(parseSingleItemToken(token, hx, hy, layer, legend, salt, waveTag));
    }
  }
}

function parseSingleLayer(
  levelId: string,
  layerLines: readonly string[],
  layer: number,
  baseCols: number,
  baseRows: number,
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
    parseLayerRow(tokens, row, layer, legend, salt, waveTag, items, obstacles);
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
      wave.legend,
      salt + waveIndex * 31,
      waveTag,
      items,
      obstacles,
    );
  }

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
      { layers: config.layers, legend: config.legend },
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
    { layers: config.layers, legend: config.legend },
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
