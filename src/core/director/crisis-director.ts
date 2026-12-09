import type {
  ItemCategoryId,
  LevelConfig,
  LevelSlotBlueprint,
  SlideDirection,
  WaveScheduleSpec
} from "../../configs/types";
import { SeededPRNG } from "../prng/seeded-prng";
import { type BoardBounds, type BoardTile, listSlidableTiles } from "../topology/slide-topology";

export interface BuildBoardOptions {
  readonly config: LevelConfig;
  readonly seed: number;
  readonly bounds: BoardBounds;
}

export interface BuiltLevelBoard {
  readonly tiles: readonly BoardTile[];
  readonly guaranteedSolutionOrder: readonly string[];
}

interface PeelSequenceResult {
  readonly orderedTiles: BoardTile[];
  readonly peelOrderIds: string[];
}

const CELL_UNIT_PX = 82;
const GRID_PADDING_X = 34;
const GRID_PADDING_Y = 38;
const TILE_GAP_PX = 6;

function slotToGeometry(slot: LevelSlotBlueprint): Omit<BoardTile, "itemType"> {
  const layerOffset = slot.layer % 2 === 1 ? 41 : 0;
  const x = GRID_PADDING_X + slot.col * CELL_UNIT_PX + layerOffset;
  const y = GRID_PADDING_Y + slot.row * CELL_UNIT_PX + layerOffset;
  const width = slot.widthUnits * CELL_UNIT_PX - TILE_GAP_PX;
  const height = slot.heightUnits * CELL_UNIT_PX - TILE_GAP_PX;
  return {
    id: slot.slotId,
    layer: slot.layer,
    x,
    y,
    width,
    height,
    direction: slot.preferredDirection
  };
}

function unlockTopLayerBoundaryTile(
  remaining: BoardTile[],
  working: BoardTile[],
  bounds: BoardBounds
): void {
  const topLayer = Math.max(...remaining.map((t) => t.layer));
  const topTiles = remaining.filter((t) => t.layer === topLayer);
  if (topTiles.length === 0) {
    return;
  }

  let bestTile = topTiles[0];
  let bestDir: SlideDirection = "LEFT";
  let bestMargin = Number.POSITIVE_INFINITY;

  for (const tile of topTiles) {
    const margins = [
      { dir: "LEFT" as SlideDirection, dist: tile.x },
      { dir: "RIGHT" as SlideDirection, dist: bounds.width - (tile.x + tile.width) },
      { dir: "UP" as SlideDirection, dist: tile.y },
      { dir: "DOWN" as SlideDirection, dist: bounds.height - (tile.y + tile.height) }
    ];
    for (const m of margins) {
      if (m.dist < bestMargin) {
        bestMargin = m.dist;
        bestTile = tile;
        bestDir = m.dir;
      }
    }
  }

  if (!bestTile) {
    return;
  }
  const remIdx = remaining.findIndex((t) => t.id === bestTile.id);
  const workIdx = working.findIndex((t) => t.id === bestTile.id);
  const patched: BoardTile = { ...bestTile, direction: bestDir };
  if (remIdx >= 0) remaining[remIdx] = patched;
  if (workIdx >= 0) working[workIdx] = patched;
}

function edgePriorityScore(tile: BoardTile, bounds: BoardBounds): number {
  const cx = tile.x + tile.width / 2 - bounds.width / 2;
  const cy = tile.y + tile.height / 2 - bounds.height / 2;
  return tile.layer * 10_000 + Math.hypot(cx, cy);
}

function extractGuaranteedPeelSequence(
  rawSlots: readonly LevelSlotBlueprint[],
  prng: SeededPRNG,
  bounds: BoardBounds
): PeelSequenceResult {
  const placeholderType: ItemCategoryId = "coffee_cup";
  const working: BoardTile[] = rawSlots.map((slot) => ({
    ...slotToGeometry(slot),
    itemType: placeholderType
  }));

  const remaining = [...working];
  const peelOrderIds: string[] = [];

  while (remaining.length > 0) {
    let slidable = listSlidableTiles(remaining, bounds);
    let guard = 0;
    while (slidable.length === 0 && guard < 8) {
      guard += 1;
      unlockTopLayerBoundaryTile(remaining, working, bounds);
      slidable = listSlidableTiles(remaining, bounds);
    }
    if (slidable.length === 0) {
      break;
    }

    const maxLayer = Math.max(...slidable.map((t) => t.layer));
    const topSlidable = slidable
      .filter((t) => t.layer === maxLayer)
      .sort((a, b) => edgePriorityScore(b, bounds) - edgePriorityScore(a, bounds));

    const topBand = topSlidable.slice(0, Math.min(3, topSlidable.length));
    const chosen = prng.pick(topBand);
    peelOrderIds.push(chosen.id);
    const removeIdx = remaining.findIndex((t) => t.id === chosen.id);
    if (removeIdx >= 0) {
      remaining.splice(removeIdx, 1);
    }
  }

  return { orderedTiles: working, peelOrderIds };
}

function resolveWaveForRatio(waves: readonly WaveScheduleSpec[], ratio: number): WaveScheduleSpec {
  for (const wave of waves) {
    if (ratio >= wave.startRatio && ratio < wave.endRatio) {
      return wave;
    }
  }
  return (
    waves[waves.length - 1] ?? {
      startRatio: 0,
      endRatio: 1,
      windowTriplets: 2,
      interleaveDepth: 1
    }
  );
}

function buildCrisisInterleavedBatch(
  distinctTypes: readonly ItemCategoryId[],
  interleaveDepth: number,
  prng: SeededPRNG
): ItemCategoryId[] {
  if (distinctTypes.length === 3 && interleaveDepth >= 3) {
    const [a, b, c] = distinctTypes;
    if (a !== undefined && b !== undefined && c !== undefined) {
      const firstSix = prng.shuffle([a, a, b, b, c, c]);
      const lastThree = prng.shuffle([a, b, c]);
      return [...firstSix, ...lastThree];
    }
  }
  const flat: ItemCategoryId[] = [];
  for (const item of distinctTypes) {
    flat.push(item, item, item);
  }
  return interleaveDepth <= 1 ? flat : prng.shuffle(flat);
}

function assignWaveTriplets(
  peelOrderIds: readonly string[],
  config: LevelConfig,
  prng: SeededPRNG
): Map<string, ItemCategoryId> {
  const totalTiles = peelOrderIds.length;
  if (totalTiles % 3 !== 0) {
    throw new Error(`Level ${config.levelId} slot count ${totalTiles} must be divisible by 3`);
  }
  const pool = prng.shuffle(config.itemPool);
  const cruisePool = pool.slice(0, Math.min(2, pool.length));
  const crisisPool = pool.length > 2 ? pool.slice(2) : pool;
  const hasCrisisFinal = !config.adProtected && totalTiles >= 27;
  const crisisBoundary = hasCrisisFinal ? totalTiles - 9 : totalTiles;

  const typeByTileId = new Map<string, ItemCategoryId>();
  let cursor = 0;
  let cruiseIdx = 0;
  let crisisIdx = 0;

  while (cursor < totalTiles) {
    const progress = cursor / totalTiles;
    const wave = resolveWaveForRatio(config.waves, progress);
    const limitTile = cursor < crisisBoundary ? crisisBoundary : totalTiles;
    const availTriplets = (limitTile - cursor) / 3;
    const batchTriplets = Math.max(1, Math.min(3, Math.min(wave.windowTriplets, availTriplets)));
    const selectedTypes: ItemCategoryId[] = [];

    if (cursor < crisisBoundary && wave.interleaveDepth <= 1) {
      for (let t = 0; t < batchTriplets; t += 1) {
        const chosen = cruisePool[(cruiseIdx + t) % cruisePool.length] ?? "coffee_cup";
        selectedTypes.push(chosen);
      }
      cruiseIdx += 1;
    } else {
      const source = cursor >= crisisBoundary ? crisisPool : pool;
      for (let t = 0; t < batchTriplets; t += 1) {
        const chosen = source[(crisisIdx + t) % source.length] ?? "coffee_cup";
        selectedTypes.push(chosen);
      }
      crisisIdx += batchTriplets;
    }

    const depth = cursor >= crisisBoundary ? 3 : wave.interleaveDepth;
    const orderedBatch = buildCrisisInterleavedBatch(selectedTypes, depth, prng);
    for (let k = 0; k < orderedBatch.length; k += 1) {
      const slotId = peelOrderIds[cursor + k];
      const itemType = orderedBatch[k];
      if (slotId !== undefined && itemType !== undefined) {
        typeByTileId.set(slotId, itemType);
      }
    }
    cursor += orderedBatch.length;
  }

  return typeByTileId;
}

export function buildDeterministicBoard(options: Readonly<BuildBoardOptions>): BuiltLevelBoard {
  const prng = new SeededPRNG((options.config.baseSeed ^ options.seed) >>> 0);
  const { orderedTiles, peelOrderIds } = extractGuaranteedPeelSequence(
    options.config.slots,
    prng.fork(101),
    options.bounds
  );
  const typeByTileId = assignWaveTriplets(peelOrderIds, options.config, prng.fork(202));

  const tiles: BoardTile[] = orderedTiles.map((tile) => ({
    ...tile,
    itemType: typeByTileId.get(tile.id) ?? "coffee_cup"
  }));

  return {
    tiles,
    guaranteedSolutionOrder: peelOrderIds.filter((id) => typeByTileId.has(id))
  };
}

export function shuffleRemainingTiles(
  activeTiles: readonly BoardTile[],
  prng: SeededPRNG,
  bounds: BoardBounds
): BoardTile[] {
  const slidableIds = new Set(listSlidableTiles(activeTiles, bounds).map((t) => t.id));
  const types = prng.shuffle(activeTiles.map((t) => t.itemType));
  const grouped = new Map<ItemCategoryId, ItemCategoryId[]>();
  for (const item of types) {
    const bucket = grouped.get(item) ?? [];
    bucket.push(item);
    grouped.set(item, bucket);
  }
  const prioritized = [...grouped.values()].sort((a, b) => b.length - a.length).flat();
  const frontFirst = [...activeTiles].sort(
    (a, b) => Number(slidableIds.has(b.id)) - Number(slidableIds.has(a.id))
  );
  const reassigned = new Map<string, ItemCategoryId>();
  frontFirst.forEach((tile, index) => {
    reassigned.set(tile.id, prioritized[index] ?? tile.itemType);
  });
  return activeTiles.map((tile) => ({
    ...tile,
    itemType: reassigned.get(tile.id) ?? tile.itemType
  }));
}
