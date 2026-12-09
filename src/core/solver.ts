import type { AsciiLevelConfig, DeskItem, DeskState, ItemId } from "../configs/types";
import { parseAsciiLevel } from "./level-parser";
import { SeededPRNG } from "./prng/seeded-prng";
import { doFootprintsOverlap } from "./rules";
import { type SessionState, createInitialSession, reduceSession } from "./session-reducer";

export interface SolverResult {
  readonly solvable: boolean;
  readonly solutionItemIds: readonly string[];
  readonly totalSteps: number;
  readonly visitedStates: number;
}

export interface DifficultyAuditResult {
  readonly levelId: string;
  readonly totalItems: number;
  readonly distinctTypes: number;
  readonly solvable: boolean;
  readonly solutionSteps: number;
  readonly botWinRate: number;
  readonly medianFailProgress: number;
}

interface FastBoardGraph {
  readonly items: readonly DeskItem[];
  readonly itemBlockers: ReadonlyArray<readonly number[]>;
  readonly catBlockers: ReadonlyArray<readonly number[]>;
  readonly permanentlyBlocked: Uint8Array;
  readonly initialCatZzz: readonly number[];
}

function encodeItemBitmasks(
  items: readonly DeskItem[],
  indexById: ReadonlyMap<string, number>,
): string {
  const buckets = [0, 0, 0, 0];
  for (const item of items) {
    const idx = indexById.get(item.id) ?? 0;
    const slot = Math.min(3, Math.trunc(idx / 30));
    const bit = idx % 30;
    buckets[slot] = (buckets[slot] ?? 0) | (1 << bit);
  }
  return buckets.map((b) => b.toString(36)).join(".");
}

function buildStateKey(state: SessionState, indexById: ReadonlyMap<string, number>): string {
  const maskPart = encodeItemBitmasks(state.desk.items, indexById);
  const catKey = state.desk.obstacles
    .filter((obs) => obs.kind === "sleeping_cat")
    .map((obs) => obs.remainingZzz)
    .join(",");
  const trayKey = state.tray.map((slot) => slot.itemType.slice(0, 3)).join("");
  return `${maskPart}:${trayKey}:${catKey}`;
}

function countTypeInTray(state: SessionState, itemType: ItemId): number {
  let count = 0;
  for (const slot of state.tray) {
    if (slot.itemType === itemType) count += 1;
  }
  return count;
}

function scoreBoardNeighbors(state: SessionState, item: DeskItem): number {
  let unblocksCount = 0;
  let uncoveredSameType = 0;
  for (const other of state.desk.items) {
    if (other.id === item.id) continue;
    if (item.layer > other.layer && doFootprintsOverlap(item.hx, item.hy, other.hx, other.hy)) {
      unblocksCount += 1;
    }
    if (other.itemType === item.itemType && state.floatingIds.has(other.id)) {
      uncoveredSameType += 1;
    }
  }
  return uncoveredSameType * 45 + unblocksCount * 24;
}

function scoreCandidateMove(state: SessionState, item: DeskItem): number {
  const countInTray = countTypeInTray(state, item.itemType);
  if (countInTray === 2) return 1000 + scoreBoardNeighbors(state, item);
  return countInTray * 140 + scoreBoardNeighbors(state, item) + item.layer * 8;
}

function findSafeExposedTripletLead(
  state: SessionState,
  sortedFloating: readonly DeskItem[],
): DeskItem | null {
  const exposedByType = new Map<ItemId, number>();
  for (const item of sortedFloating) {
    exposedByType.set(item.itemType, (exposedByType.get(item.itemType) ?? 0) + 1);
  }
  for (const item of sortedFloating) {
    const inTray = countTypeInTray(state, item.itemType);
    const exposed = exposedByType.get(item.itemType) ?? 0;
    const safeCapacity = inTray === 2 || state.tray.length - inTray <= 4;
    if (inTray + exposed >= 3 && safeCapacity) {
      return item;
    }
  }
  return null;
}

function orderedCandidates(state: SessionState): DeskItem[] {
  const floating = state.desk.items.filter((item) => state.floatingIds.has(item.id));
  floating.sort((a, b) => scoreCandidateMove(state, b) - scoreCandidateMove(state, a));

  const dominant = findSafeExposedTripletLead(state, floating);
  return dominant ? [dominant] : floating;
}

function searchDfsSolution(
  current: SessionState,
  indexById: ReadonlyMap<string, number>,
  visited: Set<string>,
  maxVisited: number,
  solutionPath: string[],
): boolean {
  if (current.phase === "CLEARED") return true;
  if (current.phase === "BOX_FULL" || visited.size >= maxVisited) return false;

  const key = buildStateKey(current, indexById);
  if (visited.has(key)) return false;
  visited.add(key);

  for (const candidate of orderedCandidates(current)) {
    const next = reduceSession(current, {
      type: "TAP_ITEM",
      itemId: candidate.id,
    }).state;
    solutionPath.push(candidate.id);
    if (searchDfsSolution(next, indexById, visited, maxVisited, solutionPath)) {
      return true;
    }
    solutionPath.pop();
  }
  return false;
}

export function solveLevel(config: AsciiLevelConfig, maxVisited = 25_000): SolverResult {
  const initial = createInitialSession(config);
  const indexById = new Map<string, number>();
  initial.desk.items.forEach((item, idx) => {
    indexById.set(item.id, idx);
  });

  const visited = new Set<string>();
  const solutionPath: string[] = [];
  const solvable = searchDfsSolution(initial, indexById, visited, maxVisited, solutionPath);

  return {
    solvable,
    solutionItemIds: solvable ? solutionPath : [],
    totalSteps: initial.totalItems,
    visitedStates: visited.size,
  };
}

function computeSingleItemBlockers(
  target: DeskItem,
  items: readonly DeskItem[],
  cats: DeskState["obstacles"],
  permObs: DeskState["obstacles"],
): {
  readonly upperItems: number[];
  readonly upperCats: number[];
  readonly permBlocked: boolean;
} {
  const upperItems: number[] = [];
  for (let j = 0; j < items.length; j += 1) {
    const other = items[j];
    if (
      other &&
      other.layer > target.layer &&
      doFootprintsOverlap(other.hx, other.hy, target.hx, target.hy)
    ) {
      upperItems.push(j);
    }
  }
  const upperCats: number[] = [];
  for (let c = 0; c < cats.length; c += 1) {
    const cat = cats[c];
    if (
      cat &&
      cat.layer > target.layer &&
      doFootprintsOverlap(cat.hx, cat.hy, target.hx, target.hy)
    ) {
      upperCats.push(c);
    }
  }
  const permBlocked = permObs.some(
    (obs) => obs.layer > target.layer && doFootprintsOverlap(obs.hx, obs.hy, target.hx, target.hy),
  );
  return { upperItems, upperCats, permBlocked };
}

function buildFastBoardGraph(desk: DeskState): FastBoardGraph {
  const items = desk.items;
  const cats = desk.obstacles.filter((o) => o.kind === "sleeping_cat");
  const permObs = desk.obstacles.filter((o) => o.kind !== "sleeping_cat");
  const itemBlockers: number[][] = [];
  const catBlockers: number[][] = [];
  const permanentlyBlocked = new Uint8Array(items.length);

  for (let i = 0; i < items.length; i += 1) {
    const target = items[i];
    if (!target) continue;
    const res = computeSingleItemBlockers(target, items, cats, permObs);
    itemBlockers.push(res.upperItems);
    catBlockers.push(res.upperCats);
    if (res.permBlocked) permanentlyBlocked[i] = 1;
  }

  return {
    items,
    itemBlockers,
    catBlockers,
    permanentlyBlocked,
    initialCatZzz: cats.map((c) => c.remainingZzz),
  };
}

function hasActiveBlocker(indices: readonly number[], flags: Uint8Array | Int16Array): boolean {
  for (const idx of indices) {
    if ((flags[idx] ?? 0) > 0) return true;
  }
  return false;
}

function isFastItemUncovered(
  idx: number,
  graph: FastBoardGraph,
  alive: Uint8Array,
  catZzz: Int16Array,
): boolean {
  if (alive[idx] === 0 || graph.permanentlyBlocked[idx] === 1) return false;
  if (hasActiveBlocker(graph.itemBlockers[idx] ?? [], alive)) return false;
  return !hasActiveBlocker(graph.catBlockers[idx] ?? [], catZzz);
}

function collectUncoveredIndices(
  graph: FastBoardGraph,
  alive: Uint8Array,
  catZzz: Int16Array,
): number[] {
  const out: number[] = [];
  for (let i = 0; i < graph.items.length; i += 1) {
    if (isFastItemUncovered(i, graph, alive, catZzz)) out.push(i);
  }
  return out;
}

function filterIndicesByCount(
  uncovered: readonly number[],
  items: readonly DeskItem[],
  counts: ReadonlyMap<ItemId, number>,
  minCount: number,
  exact: boolean,
): number[] {
  return uncovered.filter((idx) => {
    const c = counts.get(items[idx]?.itemType ?? "coffee_cup") ?? 0;
    return exact ? c === minCount : c >= minCount;
  });
}

function countIndexedTypes(
  indices: readonly number[],
  items: readonly DeskItem[],
): Map<ItemId, number> {
  const counts = new Map<ItemId, number>();
  for (const idx of indices) {
    const t = items[idx]?.itemType ?? "coffee_cup";
    counts.set(t, (counts.get(t) ?? 0) + 1);
  }
  return counts;
}

function pickFastCasualMove(
  uncovered: readonly number[],
  items: readonly DeskItem[],
  tray: readonly ItemId[],
  prng: SeededPRNG,
): number {
  const trayCounts = new Map<ItemId, number>();
  for (const t of tray) trayCounts.set(t, (trayCounts.get(t) ?? 0) + 1);

  const third = filterIndicesByCount(uncovered, items, trayCounts, 2, true);
  if (third.length > 0 && prng.nextFloat() < 0.97) return prng.pick(third);

  const second = filterIndicesByCount(uncovered, items, trayCounts, 1, true);
  if (second.length > 0 && prng.nextFloat() < 0.72) return prng.pick(second);

  const boardCounts = countIndexedTypes(uncovered, items);
  const pairs = filterIndicesByCount(uncovered, items, boardCounts, 2, false);
  if (pairs.length > 0 && prng.nextFloat() < 0.56) return prng.pick(pairs);

  return prng.pick(uncovered);
}

function decrementPositiveCats(catZzz: Int16Array): void {
  for (let c = 0; c < catZzz.length; c += 1) {
    const cur = catZzz[c] ?? 0;
    if (cur > 0) catZzz[c] = cur - 1;
  }
}

function applyFastTrayTap(tray: ItemId[], tappedType: ItemId, catZzz: Int16Array): boolean {
  tray.push(tappedType);
  const sameCount = tray.filter((t) => t === tappedType).length;
  if (sameCount < 3) return false;

  for (let i = tray.length - 1; i >= 0; i -= 1) {
    if (tray[i] === tappedType) tray.splice(i, 1);
  }
  decrementPositiveCats(catZzz);
  return true;
}

function runFastBotGame(
  graph: FastBoardGraph,
  seed: number,
): { readonly won: boolean; readonly clearedTriplets: number } {
  const prng = new SeededPRNG(seed);
  const total = graph.items.length;
  const alive = new Uint8Array(total);
  alive.fill(1);
  const catZzz = Int16Array.from(graph.initialCatZzz);
  const tray: ItemId[] = [];
  let clearedTriplets = 0;

  for (let step = 0; step < total; step += 1) {
    const uncovered = collectUncoveredIndices(graph, alive, catZzz);
    if (uncovered.length === 0) break;
    const chosenIdx = pickFastCasualMove(uncovered, graph.items, tray, prng);
    alive[chosenIdx] = 0;
    const tappedType = graph.items[chosenIdx]?.itemType ?? "coffee_cup";
    if (applyFastTrayTap(tray, tappedType, catZzz)) {
      clearedTriplets += 1;
    } else if (tray.length >= 7) {
      break;
    }
  }

  return { won: clearedTriplets * 3 === total, clearedTriplets };
}

export function simulateBotWinStats(
  config: AsciiLevelConfig,
  runs = 400,
): {
  readonly totalItems: number;
  readonly distinctTypes: number;
  readonly botWinRate: number;
  readonly medianFailProgress: number;
} {
  const desk = parseAsciiLevel(config);
  const graph = buildFastBoardGraph(desk);
  const distinctTypes = new Set(desk.items.map((item) => item.itemType)).size;
  const totalItems = desk.items.length;

  let wins = 0;
  const failRatios: number[] = [];

  for (let i = 1; i <= runs; i += 1) {
    const seed = (i * 2654435761 + (config.index + 11) * 97) >>> 0;
    const res = runFastBotGame(graph, seed);
    if (res.won) {
      wins += 1;
    } else {
      failRatios.push((res.clearedTriplets * 3) / Math.max(1, totalItems));
    }
  }

  failRatios.sort((a, b) => a - b);
  const medianFailProgress = failRatios[Math.floor(failRatios.length / 2)] ?? 1;

  return {
    totalItems,
    distinctTypes,
    botWinRate: wins / runs,
    medianFailProgress,
  };
}

export function auditLevelDifficulty(config: AsciiLevelConfig, runs = 400): DifficultyAuditResult {
  const solved = solveLevel(config);
  const stats = simulateBotWinStats(config, runs);

  return {
    levelId: config.id,
    totalItems: stats.totalItems,
    distinctTypes: stats.distinctTypes,
    solvable: solved.solvable,
    solutionSteps: solved.totalSteps,
    botWinRate: stats.botWinRate,
    medianFailProgress: stats.medianFailProgress,
  };
}
