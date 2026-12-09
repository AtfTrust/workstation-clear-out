import {
  ALL_ITEM_IDS,
  type AsciiLevelConfig,
  type DayId,
  type ItemId,
  type SlideDirection,
} from "../configs/types";
import { SeededPRNG } from "./prng/seeded-prng";

export interface ConstructiveSpec {
  readonly id: string;
  readonly index: number;
  readonly day: DayId;
  readonly clock: string;
  readonly title: string;
  readonly adProtected: boolean;
  readonly cols: number;
  readonly rows: number;
  readonly triplets: number;
  readonly typeCount: number;
  readonly obstacles: readonly string[];
  readonly stickyCount: number;
  readonly interleaveWidth: number;
  readonly chainDepthBias: number;
  readonly seed: number;
}

interface CellCoord {
  readonly col: number;
  readonly row: number;
}

interface PeeledSlot {
  readonly col: number;
  readonly row: number;
  readonly dirChar: string;
  readonly blockedPreviouslyPeeled: boolean;
}

interface PeelCandidate {
  readonly idx: number;
  readonly slot: PeeledSlot;
}

const KEYS = ["A", "B", "C", "D", "E", "F", "G", "H", "J", "K", "L", "M"] as const;

const DIR_VECTORS: ReadonlyArray<{
  readonly dir: SlideDirection;
  readonly ch: string;
  readonly dc: number;
  readonly dr: number;
}> = [
  { dir: "UP", ch: "^", dc: 0, dr: -1 },
  { dir: "DOWN", ch: "v", dc: 0, dr: 1 },
  { dir: "LEFT", ch: "<", dc: -1, dr: 0 },
  { dir: "RIGHT", ch: ">", dc: 1, dr: 0 },
];

function scanRay(
  col: number,
  row: number,
  dc: number,
  dr: number,
  cols: number,
  rows: number,
  targetSet: ReadonlySet<string>,
): boolean {
  let c = col + dc;
  let r = row + dr;
  while (c >= 0 && c < cols && r >= 0 && r < rows) {
    if (targetSet.has(`${c},${r}`)) return true;
    c += dc;
    r += dr;
  }
  return false;
}

function buildOccupiedForStep(
  remaining: readonly CellCoord[],
  fixedWalls: ReadonlySet<string>,
  catWalls: ReadonlyArray<{ readonly key: string; readonly wakeStep: number }>,
  stepIdx: number,
): Set<string> {
  const occupied = new Set<string>(fixedWalls);
  for (const cat of catWalls) {
    if (stepIdx < cat.wakeStep) occupied.add(cat.key);
  }
  for (const pt of remaining) {
    occupied.add(`${pt.col},${pt.row}`);
  }
  return occupied;
}

function collectClearCandidates(
  remaining: readonly CellCoord[],
  occupied: ReadonlySet<string>,
  peeledSet: ReadonlySet<string>,
  cols: number,
  rows: number,
): PeelCandidate[] {
  const candidates: PeelCandidate[] = [];
  for (let i = 0; i < remaining.length; i += 1) {
    const pt = remaining[i];
    if (!pt) continue;
    for (const dv of DIR_VECTORS) {
      if (!scanRay(pt.col, pt.row, dv.dc, dv.dr, cols, rows, occupied)) {
        candidates.push({
          idx: i,
          slot: {
            col: pt.col,
            row: pt.row,
            dirChar: dv.ch,
            blockedPreviouslyPeeled: scanRay(pt.col, pt.row, dv.dc, dv.dr, cols, rows, peeledSet),
          },
        });
      }
    }
  }
  return candidates;
}

function partitionObstacleWalls(
  obstacleEntries: ReadonlyArray<{ readonly pt: CellCoord; readonly token: string }>,
): {
  readonly fixedWalls: Set<string>;
  readonly catWalls: Array<{ readonly key: string; readonly wakeStep: number }>;
} {
  const fixedWalls = new Set<string>();
  const catWalls: Array<{ readonly key: string; readonly wakeStep: number }> = [];
  for (const obs of obstacleEntries) {
    const key = `${obs.pt.col},${obs.pt.row}`;
    if (obs.token.startsWith("Z")) {
      catWalls.push({ key, wakeStep: Number.parseInt(obs.token.slice(1), 10) * 3 + 3 });
    } else {
      fixedWalls.add(key);
    }
  }
  return { fixedWalls, catWalls };
}

function extractGuaranteedPeelSlots(
  itemCoords: readonly CellCoord[],
  obstacleEntries: ReadonlyArray<{ readonly pt: CellCoord; readonly token: string }>,
  cols: number,
  rows: number,
  chainDepthBias: number,
  prng: SeededPRNG,
): PeeledSlot[] | null {
  const remaining = [...itemCoords];
  const { fixedWalls, catWalls } = partitionObstacleWalls(obstacleEntries);
  const peeledSet = new Set<string>();
  const result: PeeledSlot[] = [];

  while (remaining.length > 0) {
    const occupied = buildOccupiedForStep(remaining, fixedWalls, catWalls, result.length);
    const candidates = collectClearCandidates(remaining, occupied, peeledSet, cols, rows);
    if (candidates.length === 0) return null;

    const chained = candidates.filter((c) => c.slot.blockedPreviouslyPeeled);
    const chosen =
      chained.length > 0 && prng.nextFloat() < chainDepthBias
        ? prng.pick(chained)
        : prng.pick(candidates);

    result.push(chosen.slot);
    peeledSet.add(`${chosen.slot.col},${chosen.slot.row}`);
    remaining.splice(chosen.idx, 1);
  }
  return result;
}

function interleaveTwoKeys(a: string, b: string, prng: SeededPRNG): string[] {
  return a === b ? [a, a, a, b, b, b] : prng.shuffle([a, a, b, b]).concat([a, b]);
}

function interleaveThreeKeys(a: string, b: string, c: string): string[] {
  const hasDup = a === b || b === c || a === c;
  return hasDup ? [a, a, a, b, b, b, c, c, c] : [a, b, c, a, b, a, c, b, c];
}

function interleaveChunkKeys(chunk: readonly string[], prng: SeededPRNG): string[] {
  const a = chunk[0] ?? "A";
  if (chunk.length === 1) return [a, a, a];
  const b = chunk[1] ?? "B";
  if (chunk.length === 2) return interleaveTwoKeys(a, b, prng);
  return interleaveThreeKeys(a, b, chunk[2] ?? "C");
}

function scheduleSafeTripletKeys(
  triplets: number,
  typeCount: number,
  interleaveWidth: number,
  prng: SeededPRNG,
): string[] {
  const shuffledTypes = prng.shuffle(
    Array.from({ length: typeCount }, (_, idx) => KEYS[idx] ?? "A"),
  );
  const groupKeys = Array.from(
    { length: triplets },
    (_, t) => shuffledTypes[t % shuffledTypes.length] ?? "A",
  );
  const width = Math.max(1, Math.min(3, interleaveWidth));
  const sequence: string[] = [];

  for (let g = 0; g < groupKeys.length; g += width) {
    sequence.push(...interleaveChunkKeys(groupKeys.slice(g, g + width), prng));
  }
  return sequence;
}

function setCellToken(grid: string[][], col: number, row: number, token: string): void {
  const rowArr = grid[row];
  if (rowArr) rowArr[col] = token;
}

function populateAsciiGrid(
  cols: number,
  rows: number,
  obstacleEntries: ReadonlyArray<{ readonly pt: CellCoord; readonly token: string }>,
  peelSlots: readonly PeeledSlot[],
  keysSeq: readonly string[],
  stickyBudget: number,
): string[] {
  const grid: string[][] = Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => "."),
  );
  for (const obs of obstacleEntries) {
    setCellToken(grid, obs.pt.col, obs.pt.row, obs.token);
  }

  let stickiesLeft = stickyBudget;
  for (let i = peelSlots.length - 1; i >= 0; i -= 1) {
    const slot = peelSlots[i];
    if (!slot) continue;
    const addSticky = slot.blockedPreviouslyPeeled && stickiesLeft > 0;
    if (addSticky) stickiesLeft -= 1;
    const suffix = addSticky ? "?" : "";
    setCellToken(grid, slot.col, slot.row, `${keysSeq[i] ?? "A"}${slot.dirChar}${suffix}`);
  }
  return grid.map((r) => r.join(" "));
}

export function buildConstructiveLevel(spec: ConstructiveSpec): AsciiLevelConfig | null {
  const totalNeeded = spec.obstacles.length + spec.triplets * 3;
  if (totalNeeded > spec.cols * spec.rows) return null;

  const prng = new SeededPRNG(spec.seed);
  const allCells: CellCoord[] = [];
  for (let r = 0; r < spec.rows; r += 1) {
    for (let c = 0; c < spec.cols; c += 1) {
      allCells.push({ col: c, row: r });
    }
  }

  const shuffledCells = prng.shuffle(allCells);
  const obstacleEntries = spec.obstacles.map((token, idx) => ({
    token,
    pt: shuffledCells[idx] ?? { col: 0, row: 0 },
  }));

  const peelSlots = extractGuaranteedPeelSlots(
    shuffledCells.slice(spec.obstacles.length, totalNeeded),
    obstacleEntries,
    spec.cols,
    spec.rows,
    spec.chainDepthBias,
    prng,
  );
  if (!peelSlots) return null;

  const itemPool = prng.shuffle([...ALL_ITEM_IDS]).slice(0, spec.typeCount);
  const legend: Record<string, ItemId> = {};
  itemPool.forEach((itemId, idx) => {
    legend[KEYS[idx] ?? "A"] = itemId;
  });

  const keysSeq = scheduleSafeTripletKeys(
    spec.triplets,
    itemPool.length,
    spec.interleaveWidth,
    prng,
  );

  return {
    id: spec.id,
    index: spec.index,
    day: spec.day,
    clock: spec.clock,
    title: spec.title,
    adProtected: spec.adProtected,
    cols: spec.cols,
    rows: spec.rows,
    layout: populateAsciiGrid(
      spec.cols,
      spec.rows,
      obstacleEntries,
      peelSlots,
      keysSeq,
      spec.stickyCount,
    ),
    legend,
    difficultyBand: { minBotWinRate: 0.01, maxBotWinRate: 1.0 },
  };
}
