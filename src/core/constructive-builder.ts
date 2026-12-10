import {
  ALL_ITEM_IDS,
  type AsciiLevelConfig,
  type AsciiWaveConfig,
  type ChapterId,
  ITEM_SUITE_MAP,
  type ItemId,
  type ItemSuiteId,
} from "../configs/types";
import { SeededPRNG } from "./prng/seeded-prng";
import { doFootprintsOverlap } from "./rules";
import { type TraySlot, insertIntoTray } from "./tray/tray-machine";

export type ShapeMaskId =
  | "standard"
  | "keyboard"
  | "coffee"
  | "twin_towers"
  | "courtyard"
  | "cat_face";

export interface WaveConstructiveSpec {
  readonly cols: number;
  readonly rows: number;
  readonly layerCount: number;
  readonly triplets: number;
  readonly typeCount: number;
  readonly preferredSuites?: readonly ItemSuiteId[];
  readonly shapeMask?: ShapeMaskId;
  readonly obstacles: readonly string[];
  readonly stickyCount: number;
  readonly folderCount?: number;
  readonly urgentCount?: number;
  readonly interleaveWidth: number;
  readonly mixRatio?: number;
  readonly chainDepthBias: number;
  readonly seed: number;
}

export interface ConstructiveSpec extends WaveConstructiveSpec {
  readonly id: string;
  readonly index: number;
  readonly chapter: ChapterId;
  readonly stageNumber: number;
  readonly title: string;
  readonly adProtected: boolean;
  readonly isBoss?: boolean;
  readonly parTimeSec?: number;
  readonly extraWaveSpecs?: readonly WaveConstructiveSpec[];
}

interface LayerSlot {
  readonly col: number;
  readonly row: number;
  readonly layer: number;
  readonly hx: number;
  readonly hy: number;
  capacity: number;
}

interface AssignedEntry {
  readonly slot: LayerSlot;
  readonly key: string;
  readonly sheetOrder: number;
  readonly initiallyCovered: boolean;
}

const KEYS = [
  "A",
  "B",
  "C",
  "D",
  "E",
  "F",
  "G",
  "H",
  "I",
  "J",
  "K",
  "L",
  "M",
  "N",
  "O",
  "P",
  "Q",
  "R",
  "S",
  "T",
  "U",
  "V",
  "W",
  "X",
] as const;

type MaskPredicate = (
  col: number,
  row: number,
  cMax: number,
  rMax: number,
  layer: number,
  nx: number,
  ny: number,
) => boolean;

const SHAPE_MASK_PREDICATES: Readonly<Record<ShapeMaskId, MaskPredicate>> = {
  standard: () => true,
  twin_towers: (_col, row, _cMax, _rMax, layer, nx) =>
    layer >= 2 || Math.abs(nx) >= 0.14 || row === 0,
  courtyard: (_col, _row, _cMax, _rMax, layer, nx, ny) => {
    const radial = Math.max(Math.abs(nx), Math.abs(ny));
    return layer >= 2 ? radial <= 0.28 : radial >= 0.18;
  },
  keyboard: (col, row, cMax, rMax) => !(row === rMax - 1 && (col === 0 || col === cMax - 1)),
  coffee: (col, row, cMax, rMax, layer) => !(row === rMax - 1 && col === cMax - 1 && layer === 0),
  cat_face: (_col, row, _cMax, _rMax, layer, nx) =>
    !(row === 0 && Math.abs(nx) < 0.18 && layer === 0),
};

function passesShapeMask(
  shape: ShapeMaskId,
  col: number,
  row: number,
  cMax: number,
  rMax: number,
  layer: number,
): boolean {
  if (cMax <= 3 || rMax <= 3) return true;
  const nx = (col + 0.5) / cMax - 0.5;
  const ny = (row + 0.5) / rMax - 0.5;
  return SHAPE_MASK_PREDICATES[shape](col, row, cMax, rMax, layer, nx, ny);
}

function enumerateSingleLayerSlots(
  cols: number,
  rows: number,
  layer: number,
  shape: ShapeMaskId,
): LayerSlot[] {
  const isOdd = layer % 2 === 1;
  const cMax = isOdd ? cols - 1 : cols;
  const rMax = isOdd ? rows - 1 : rows;
  const off = isOdd ? 1 : 0;
  const out: LayerSlot[] = [];

  for (let row = 0; row < rMax; row += 1) {
    for (let col = 0; col < cMax; col += 1) {
      if (passesShapeMask(shape, col, row, cMax, rMax, layer)) {
        out.push({ col, row, layer, hx: col * 2 + off, hy: row * 2 + off, capacity: 1 });
      }
    }
  }
  return out;
}

function enumerateMaskedLayerSlots(
  cols: number,
  rows: number,
  layerCount: number,
  shape: ShapeMaskId,
): LayerSlot[] {
  const slots: LayerSlot[] = [];
  for (let layer = 0; layer < layerCount; layer += 1) {
    slots.push(...enumerateSingleLayerSlots(cols, rows, layer, shape));
  }
  return slots;
}

function allocateFolderCapacities(
  itemSlots: readonly LayerSlot[],
  wantFolders: number,
  physicalSlotsNeeded: number,
  totalItems: number,
  prng: SeededPRNG,
): boolean {
  const baseCandidates = prng.shuffle(itemSlots.filter((s) => s.layer === 0));
  let extraAllocated = 0;
  for (let i = 0; i < wantFolders && i < baseCandidates.length; i += 1) {
    const fSlot = baseCandidates[i];
    if (fSlot && physicalSlotsNeeded + extraAllocated + 2 <= totalItems) {
      fSlot.capacity = 3;
      extraAllocated += 2;
    }
  }
  return physicalSlotsNeeded + extraAllocated === totalItems;
}

function selectPyramidAndFolders(
  spec: WaveConstructiveSpec,
  prng: SeededPRNG,
): {
  readonly itemSlots: LayerSlot[];
  readonly obstacleSlots: Array<{ readonly slot: LayerSlot; readonly token: string }>;
} | null {
  const shape = spec.shapeMask ?? "standard";
  const all = enumerateMaskedLayerSlots(spec.cols, spec.rows, spec.layerCount, shape);
  const wantFolders = Math.max(0, spec.folderCount ?? 0);
  const totalItems = spec.triplets * 3;
  const physicalSlotsNeeded = Math.max(3, totalItems - wantFolders * 2);

  if (physicalSlotsNeeded + spec.obstacles.length > all.length) return null;

  const centerHx = spec.cols - 1;
  const centerHy = spec.rows - 1;
  const scored = all.map((slot) => {
    const dist = Math.hypot(slot.hx - centerHx, slot.hy - centerHy);
    const layerPull = slot.layer * 0.82;
    return { slot, score: prng.nextFloat() * 3.1 - dist * (0.24 + layerPull * 0.15) };
  });
  scored.sort((a, b) => b.score - a.score);

  const chosen = scored.slice(0, physicalSlotsNeeded + spec.obstacles.length).map((s) => s.slot);
  const topLayer = Math.max(0, spec.layerCount - 1);
  const upperPool = chosen.filter((s) => s.layer >= Math.max(1, topLayer - 1));

  const obstacleSlots: Array<{ readonly slot: LayerSlot; readonly token: string }> = [];
  const usedSet = new Set<LayerSlot>();
  for (const token of spec.obstacles) {
    const pick = upperPool.find((s) => !usedSet.has(s)) ?? chosen.find((s) => !usedSet.has(s));
    if (!pick) return null;
    usedSet.add(pick);
    obstacleSlots.push({ slot: pick, token });
  }

  const itemSlots = chosen.filter((s) => !usedSet.has(s));
  if (!allocateFolderCapacities(itemSlots, wantFolders, physicalSlotsNeeded, totalItems, prng)) {
    return null;
  }
  return { itemSlots, obstacleSlots };
}

function selectThemedItemPool(
  typeCount: number,
  preferredSuites: readonly ItemSuiteId[] | undefined,
  prng: SeededPRNG,
): ItemId[] {
  const clamped = Math.max(3, Math.min(ALL_ITEM_IDS.length, typeCount));
  if (!preferredSuites || preferredSuites.length === 0) {
    return prng.shuffle([...ALL_ITEM_IDS]).slice(0, clamped);
  }
  const suiteSet = new Set(preferredSuites);
  const primary = prng.shuffle(ALL_ITEM_IDS.filter((id) => suiteSet.has(ITEM_SUITE_MAP[id])));
  const secondary = prng.shuffle(ALL_ITEM_IDS.filter((id) => !suiteSet.has(ITEM_SUITE_MAP[id])));
  return [...primary, ...secondary].slice(0, clamped);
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
  activeSlots: ReadonlyMap<LayerSlot, number>,
  obstacles: ReadonlyArray<{ readonly slot: LayerSlot; readonly token: string }>,
  clearedBeforeStep: number,
): boolean {
  for (const [other, rem] of activeSlots.entries()) {
    if (
      rem > 0 &&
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

function coversLowerActiveSlot(
  candidate: LayerSlot,
  activeSlots: ReadonlyMap<LayerSlot, number>,
): boolean {
  if ((activeSlots.get(candidate) ?? 0) > 1) return true;
  for (const [other, rem] of activeSlots.entries()) {
    if (
      rem > 0 &&
      candidate.layer > other.layer &&
      doFootprintsOverlap(candidate.hx, candidate.hy, other.hx, other.hy)
    ) {
      return true;
    }
  }
  return false;
}

function chooseNextPeelSlot(
  uncovered: readonly LayerSlot[],
  active: ReadonlyMap<LayerSlot, number>,
  chainDepthBias: number,
  prng: SeededPRNG,
): LayerSlot {
  const digging = uncovered.filter((s) => coversLowerActiveSlot(s, active));
  return digging.length > 0 && prng.nextFloat() < chainDepthBias
    ? prng.pick(digging)
    : prng.pick(uncovered);
}

function assignKeysAlongPeelOrder(
  itemSlots: readonly LayerSlot[],
  obstacles: ReadonlyArray<{ readonly slot: LayerSlot; readonly token: string }>,
  keysSeq: readonly string[],
  clearedTimeline: readonly number[],
  chainDepthBias: number,
  prng: SeededPRNG,
): AssignedEntry[] | null {
  const active = new Map<LayerSlot, number>();
  const pickedCount = new Map<LayerSlot, number>();
  for (const s of itemSlots) {
    active.set(s, s.capacity);
    pickedCount.set(s, 0);
  }

  const initiallyCovered = new Set<LayerSlot>(
    itemSlots.filter((s) => isSlotCoveredAtStep(s, active, obstacles, 0)),
  );
  const assigned: AssignedEntry[] = [];

  for (let step = 0; step < keysSeq.length; step += 1) {
    const clearedCount = clearedTimeline[step] ?? 0;
    const uncovered = itemSlots.filter(
      (s) => (active.get(s) ?? 0) > 0 && !isSlotCoveredAtStep(s, active, obstacles, clearedCount),
    );
    if (uncovered.length === 0) return null;

    const chosen = chooseNextPeelSlot(uncovered, active, chainDepthBias, prng);
    const order = pickedCount.get(chosen) ?? 0;
    pickedCount.set(chosen, order + 1);
    active.set(chosen, (active.get(chosen) ?? 1) - 1);

    assigned.push({
      slot: chosen,
      key: keysSeq[step] ?? "A",
      sheetOrder: order,
      initiallyCovered: initiallyCovered.has(chosen) || order > 0,
    });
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

function formatSingleSlotToken(
  entries: readonly AssignedEntry[],
  useSticky: boolean,
  useUrgent: boolean,
): string {
  if (entries.length > 1) {
    return [...entries]
      .sort((a, b) => a.sheetOrder - b.sheetOrder)
      .map((e) => e.key)
      .join("+");
  }
  const baseKey = entries[0]?.key ?? "A";
  if (useUrgent) return `${baseKey}!`;
  if (useSticky) return `${baseKey}?`;
  return baseKey;
}

function createBlankAsciiGrids(cols: number, rows: number, layerCount: number): string[][][] {
  return Array.from({ length: layerCount }, (_, layer) => {
    const isOdd = layer % 2 === 1;
    const rLen = isOdd ? rows - 1 : rows;
    const cLen = isOdd ? cols - 1 : cols;
    return Array.from({ length: rLen }, () => Array.from({ length: cLen }, () => "."));
  });
}

function groupEntriesBySlot(assigned: readonly AssignedEntry[]): Map<LayerSlot, AssignedEntry[]> {
  const bySlot = new Map<LayerSlot, AssignedEntry[]>();
  for (const entry of assigned) {
    const list = bySlot.get(entry.slot) ?? [];
    list.push(entry);
    bySlot.set(entry.slot, list);
  }
  return bySlot;
}

function isEligibleSpecialTile(entries: readonly AssignedEntry[]): boolean {
  return entries.length === 1 && Boolean(entries[0]?.initiallyCovered);
}

function renderAsciiLayers(
  cols: number,
  rows: number,
  layerCount: number,
  obstacles: ReadonlyArray<{ readonly slot: LayerSlot; readonly token: string }>,
  assigned: readonly AssignedEntry[],
  stickyBudget: number,
  urgentBudget: number,
): string[][] {
  const grids = createBlankAsciiGrids(cols, rows, layerCount);
  for (const obs of obstacles) {
    writeGridCell(grids, obs.slot.layer, obs.slot.col, obs.slot.row, obs.token);
  }

  const bySlot = groupEntriesBySlot(assigned);

  let stickiesLeft = stickyBudget;
  let urgentsLeft = urgentBudget;
  for (const slot of [...bySlot.keys()].reverse()) {
    const entries = bySlot.get(slot) ?? [];
    const eligible = isEligibleSpecialTile(entries);
    const useUrgent = eligible && urgentsLeft > 0;
    const useSticky = eligible && !useUrgent && stickiesLeft > 0;
    urgentsLeft -= useUrgent ? 1 : 0;
    stickiesLeft -= useSticky ? 1 : 0;
    writeGridCell(
      grids,
      slot.layer,
      slot.col,
      slot.row,
      formatSingleSlotToken(entries, useSticky, useUrgent),
    );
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

export function buildConstructiveWave(spec: WaveConstructiveSpec): AsciiWaveConfig | null {
  const prng = new SeededPRNG(spec.seed);
  const selected = selectPyramidAndFolders(spec, prng);
  if (!selected) return null;

  const itemPool = selectThemedItemPool(spec.typeCount, spec.preferredSuites, prng);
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
    layers: renderAsciiLayers(
      spec.cols,
      spec.rows,
      spec.layerCount,
      selected.obstacleSlots,
      assigned,
      spec.stickyCount,
      spec.urgentCount ?? 0,
    ),
    legend: pruneUnusedLegend(rawLegend, keysSeq),
  };
}

function buildOptionalExtraWaves(
  specs: readonly WaveConstructiveSpec[] | undefined,
): AsciiWaveConfig[] | null {
  if (!specs || specs.length === 0) return [];
  const out: AsciiWaveConfig[] = [];
  for (const wSpec of specs) {
    const built = buildConstructiveWave(wSpec);
    if (!built) return null;
    out.push(built);
  }
  return out;
}

function attachOptionalLevelTags(
  base: AsciiLevelConfig,
  spec: ConstructiveSpec,
  extraWaves: readonly AsciiWaveConfig[],
): AsciiLevelConfig {
  let out = base;
  if (spec.isBoss) out = { ...out, isBoss: true };
  if (spec.parTimeSec !== undefined) out = { ...out, parTimeSec: spec.parTimeSec };
  if (spec.shapeMask && spec.shapeMask !== "standard") out = { ...out, shapeTag: spec.shapeMask };
  if (extraWaves.length > 0) out = { ...out, extraWaves };
  return out;
}

export function buildConstructiveLevel(spec: ConstructiveSpec): AsciiLevelConfig | null {
  const wave1 = buildConstructiveWave(spec);
  if (!wave1) return null;
  const extraWaves = buildOptionalExtraWaves(spec.extraWaveSpecs);
  if (!extraWaves) return null;

  const base: AsciiLevelConfig = {
    id: spec.id,
    index: spec.index,
    chapter: spec.chapter,
    stageNumber: spec.stageNumber,
    title: spec.title,
    adProtected: spec.adProtected,
    cols: spec.cols,
    rows: spec.rows,
    layers: wave1.layers,
    legend: wave1.legend,
    difficultyBand: { minBotWinRate: 0.01, maxBotWinRate: 1.0 },
  };
  return attachOptionalLevelTags(base, spec, extraWaves);
}
