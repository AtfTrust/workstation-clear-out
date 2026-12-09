import { ALL_ITEM_IDS, type AsciiLevelConfig, type ChapterId, type ItemId } from "../configs/types";
import { SeededPRNG } from "./prng/seeded-prng";
import { doFootprintsOverlap } from "./rules";
import { type TraySlot, insertIntoTray } from "./tray/tray-machine";

export interface ConstructiveSpec {
  readonly id: string;
  readonly index: number;
  readonly chapter: ChapterId;
  readonly stageNumber: number;
  readonly title: string;
  readonly adProtected: boolean;
  readonly cols: number;
  readonly rows: number;
  readonly layerCount: number;
  readonly triplets: number;
  readonly typeCount: number;
  readonly obstacles: readonly string[];
  readonly stickyCount: number;
  readonly interleaveWidth: number;
  readonly mixRatio?: number;
  readonly chainDepthBias: number;
  readonly seed: number;
}

interface LayerSlot {
  readonly col: number;
  readonly row: number;
  readonly layer: number;
  readonly hx: number;
  readonly hy: number;
}

interface AssignedSlot {
  readonly slot: LayerSlot;
  readonly key: string;
  readonly initiallyCovered: boolean;
}

const KEYS = ["A", "B", "C", "D", "E", "F", "G", "H", "J", "K", "L", "M"] as const;

function enumerateSingleLayer(cols: number, rows: number, layer: number): LayerSlot[] {
  const isOdd = layer % 2 === 1;
  const cMax = isOdd ? cols - 1 : cols;
  const rMax = isOdd ? rows - 1 : rows;
  const off = isOdd ? 1 : 0;
  const slots: LayerSlot[] = [];

  for (let row = 0; row < rMax; row += 1) {
    for (let col = 0; col < cMax; col += 1) {
      slots.push({ col, row, layer, hx: col * 2 + off, hy: row * 2 + off });
    }
  }
  return slots;
}

function enumerateAllLayerSlots(cols: number, rows: number, layerCount: number): LayerSlot[] {
  const slots: LayerSlot[] = [];
  for (let layer = 0; layer < layerCount; layer += 1) {
    slots.push(...enumerateSingleLayer(cols, rows, layer));
  }
  return slots;
}

function selectPyramidSlots(
  cols: number,
  rows: number,
  layerCount: number,
  itemCount: number,
  obstacleTokens: readonly string[],
  prng: SeededPRNG,
): {
  readonly itemSlots: LayerSlot[];
  readonly obstacleSlots: Array<{ readonly slot: LayerSlot; readonly token: string }>;
} | null {
  const all = enumerateAllLayerSlots(cols, rows, layerCount);
  if (itemCount + obstacleTokens.length > all.length) return null;

  const centerHx = cols - 1;
  const centerHy = rows - 1;
  const scored = all.map((slot) => {
    const dist = Math.hypot(slot.hx - centerHx, slot.hy - centerHy);
    const layerPull = slot.layer * 0.85;
    const score = prng.nextFloat() * 3.0 - dist * (0.26 + layerPull * 0.16);
    return { slot, score };
  });
  scored.sort((a, b) => b.score - a.score);

  const chosen = scored.slice(0, itemCount + obstacleTokens.length).map((s) => s.slot);
  const topLayer = Math.max(0, layerCount - 1);
  const upperPool = chosen.filter((s) => s.layer >= Math.max(1, topLayer - 1));

  const obstacleSlots: Array<{ readonly slot: LayerSlot; readonly token: string }> = [];
  const usedSet = new Set<LayerSlot>();
  for (const token of obstacleTokens) {
    const pick = upperPool.find((s) => !usedSet.has(s)) ?? chosen.find((s) => !usedSet.has(s));
    if (!pick) return null;
    usedSet.add(pick);
    obstacleSlots.push({ slot: pick, token });
  }

  const itemSlots = chosen.filter((s) => !usedSet.has(s));
  return { itemSlots, obstacleSlots };
}

function interleaveTwoKeys(a: string, b: string, prng: SeededPRNG): string[] {
  return a === b ? [a, a, a, b, b, b] : prng.shuffle([a, a, b, b]).concat([a, b]);
}

function interleaveThreeKeys(a: string, b: string, c: string): string[] {
  const hasDup = a === b || b === c || a === c;
  return hasDup ? [a, a, a, b, b, b, c, c, c] : [a, b, c, a, b, a, c, b, c];
}

function interleaveFourKeys(a: string, b: string, c: string, d: string): string[] {
  const uniq = new Set([a, b, c, d]).size;
  if (uniq < 4) {
    return [
      ...interleaveTwoKeys(a, b, new SeededPRNG(7)),
      ...interleaveTwoKeys(c, d, new SeededPRNG(13)),
    ];
  }
  return [a, b, c, d, a, b, a, c, b, d, c, d];
}

function interleaveFiveKeys(a: string, b: string, c: string, d: string, e: string): string[] {
  const uniq = new Set([a, b, c, d, e]).size;
  if (uniq < 5) {
    return [...interleaveThreeKeys(a, b, c), ...interleaveTwoKeys(d, e, new SeededPRNG(19))];
  }
  return [a, b, c, d, e, a, a, b, c, b, d, e, c, d, e];
}

function interleaveChunkKeys(chunk: readonly string[], prng: SeededPRNG): string[] {
  const a = chunk[0] ?? "A";
  if (chunk.length === 1) return [a, a, a];
  const b = chunk[1] ?? "B";
  if (chunk.length === 2) return interleaveTwoKeys(a, b, prng);
  const c = chunk[2] ?? "C";
  if (chunk.length === 3) return interleaveThreeKeys(a, b, c);
  const d = chunk[3] ?? "D";
  if (chunk.length === 4) return interleaveFourKeys(a, b, c, d);
  return interleaveFiveKeys(a, b, c, d, chunk[4] ?? "E");
}

function scheduleSafeTripletKeys(
  triplets: number,
  typeCount: number,
  interleaveWidth: number,
  mixRatio: number,
  prng: SeededPRNG,
): string[] {
  const shuffledTypes = prng.shuffle(
    Array.from({ length: typeCount }, (_, idx) => KEYS[idx] ?? "A"),
  );
  const groupKeys = Array.from(
    { length: triplets },
    (_, t) => shuffledTypes[t % shuffledTypes.length] ?? "A",
  );
  const hiW = Math.max(1, Math.min(5, interleaveWidth));
  const loW = Math.max(1, hiW - 1);
  const sequence: string[] = [];

  let g = 0;
  while (g < groupKeys.length) {
    const chunkW = prng.nextFloat() < mixRatio ? hiW : loW;
    sequence.push(...interleaveChunkKeys(groupKeys.slice(g, g + chunkW), prng));
    g += chunkW;
  }
  return sequence;
}

function computeTripletsClearedTimeline(
  keysSeq: readonly string[],
  legend: Readonly<Record<string, ItemId>>,
): number[] {
  const timeline: number[] = [];
  let slots: readonly TraySlot[] = [];
  let cleared = 0;

  for (let i = 0; i < keysSeq.length; i += 1) {
    timeline.push(cleared);
    const key = keysSeq[i] ?? "A";
    const itemType = legend[key] ?? "coffee_cup";
    const res = insertIntoTray(slots, { itemId: `sim_${i}`, itemType });
    if (res.isFullDeadlock) return [];
    slots = res.slots;
    if (res.clearedItemType !== null) cleared += 1;
  }
  return timeline;
}

function isSlotCoveredAtStep(
  target: LayerSlot,
  remaining: readonly LayerSlot[],
  obstacles: ReadonlyArray<{ readonly slot: LayerSlot; readonly token: string }>,
  clearedBeforeStep: number,
): boolean {
  for (const other of remaining) {
    if (
      other.layer > target.layer &&
      doFootprintsOverlap(other.hx, other.hy, target.hx, target.hy)
    ) {
      return true;
    }
  }
  for (const obs of obstacles) {
    const zzz = obs.token.startsWith("Z") ? Number.parseInt(obs.token.slice(1), 10) : 999;
    if (
      zzz > clearedBeforeStep &&
      obs.slot.layer > target.layer &&
      doFootprintsOverlap(obs.slot.hx, obs.slot.hy, target.hx, target.hy)
    ) {
      return true;
    }
  }
  return false;
}

function coversAnyLowerSlot(candidate: LayerSlot, remaining: readonly LayerSlot[]): boolean {
  for (const other of remaining) {
    if (
      candidate.layer > other.layer &&
      doFootprintsOverlap(candidate.hx, candidate.hy, other.hx, other.hy)
    ) {
      return true;
    }
  }
  return false;
}

function assignKeysAlongPeelOrder(
  itemSlots: readonly LayerSlot[],
  obstacles: ReadonlyArray<{ readonly slot: LayerSlot; readonly token: string }>,
  keysSeq: readonly string[],
  clearedTimeline: readonly number[],
  chainDepthBias: number,
  prng: SeededPRNG,
): AssignedSlot[] | null {
  const remaining = [...itemSlots];
  const initiallyCoveredSet = new Set<LayerSlot>(
    remaining.filter((s) => isSlotCoveredAtStep(s, remaining, obstacles, 0)),
  );
  const assigned: AssignedSlot[] = [];

  for (let step = 0; step < keysSeq.length; step += 1) {
    const clearedCount = clearedTimeline[step] ?? 0;
    const uncovered = remaining.filter(
      (s) => !isSlotCoveredAtStep(s, remaining, obstacles, clearedCount),
    );
    if (uncovered.length === 0) return null;

    const digging = uncovered.filter((s) => coversAnyLowerSlot(s, remaining));
    const chosen =
      digging.length > 0 && prng.nextFloat() < chainDepthBias
        ? prng.pick(digging)
        : prng.pick(uncovered);

    assigned.push({
      slot: chosen,
      key: keysSeq[step] ?? "A",
      initiallyCovered: initiallyCoveredSet.has(chosen),
    });
    const idx = remaining.indexOf(chosen);
    if (idx >= 0) remaining.splice(idx, 1);
  }
  return assigned;
}

function writeGridCell(
  grids: string[][][],
  layer: number,
  col: number,
  row: number,
  token: string,
): void {
  const rowArr = grids[layer]?.[row];
  if (rowArr) rowArr[col] = token;
}

function renderAsciiLayers(
  cols: number,
  rows: number,
  layerCount: number,
  obstacles: ReadonlyArray<{ readonly slot: LayerSlot; readonly token: string }>,
  assigned: readonly AssignedSlot[],
  stickyBudget: number,
): string[][] {
  const grids: string[][][] = Array.from({ length: layerCount }, (_, layer) => {
    const isOdd = layer % 2 === 1;
    const rLen = isOdd ? rows - 1 : rows;
    const cLen = isOdd ? cols - 1 : cols;
    return Array.from({ length: rLen }, () => Array.from({ length: cLen }, () => "."));
  });

  for (const obs of obstacles) {
    writeGridCell(grids, obs.slot.layer, obs.slot.col, obs.slot.row, obs.token);
  }

  let stickiesLeft = stickyBudget;
  for (let i = assigned.length - 1; i >= 0; i -= 1) {
    const entry = assigned[i];
    if (!entry) continue;
    const useSticky = entry.initiallyCovered && stickiesLeft > 0;
    if (useSticky) stickiesLeft -= 1;
    const token = `${entry.key}${useSticky ? "?" : ""}`;
    writeGridCell(grids, entry.slot.layer, entry.slot.col, entry.slot.row, token);
  }

  return grids.map((g) => g.map((r) => r.join(" ")));
}

function pruneUnusedLegend(
  rawLegend: Readonly<Record<string, ItemId>>,
  keysSeq: readonly string[],
): Record<string, ItemId> {
  const used = new Set(keysSeq);
  const clean: Record<string, ItemId> = {};
  for (const [k, v] of Object.entries(rawLegend)) {
    if (used.has(k)) clean[k] = v;
  }
  return clean;
}

export function buildConstructiveLevel(spec: ConstructiveSpec): AsciiLevelConfig | null {
  const prng = new SeededPRNG(spec.seed);
  const selected = selectPyramidSlots(
    spec.cols,
    spec.rows,
    spec.layerCount,
    spec.triplets * 3,
    spec.obstacles,
    prng,
  );
  if (!selected) return null;

  const itemPool = prng.shuffle([...ALL_ITEM_IDS]).slice(0, spec.typeCount);
  const rawLegend: Record<string, ItemId> = {};
  itemPool.forEach((itemId, idx) => {
    rawLegend[KEYS[idx] ?? "A"] = itemId;
  });

  const keysSeq = scheduleSafeTripletKeys(
    spec.triplets,
    itemPool.length,
    spec.interleaveWidth,
    spec.mixRatio ?? 1.0,
    prng,
  );
  const clearedTimeline = computeTripletsClearedTimeline(keysSeq, rawLegend);
  if (clearedTimeline.length !== keysSeq.length) return null;

  const assigned = assignKeysAlongPeelOrder(
    selected.itemSlots,
    selected.obstacleSlots,
    keysSeq,
    clearedTimeline,
    spec.chainDepthBias,
    prng,
  );
  if (!assigned) return null;

  return {
    id: spec.id,
    index: spec.index,
    chapter: spec.chapter,
    stageNumber: spec.stageNumber,
    title: spec.title,
    adProtected: spec.adProtected,
    cols: spec.cols,
    rows: spec.rows,
    layers: renderAsciiLayers(
      spec.cols,
      spec.rows,
      spec.layerCount,
      selected.obstacleSlots,
      assigned,
      spec.stickyCount,
    ),
    legend: pruneUnusedLegend(rawLegend, keysSeq),
    difficultyBand: { minBotWinRate: 0.01, maxBotWinRate: 1.0 },
  };
}
