import type { AsciiLevelConfig, DeskItem, DeskObstacle, DeskState, ItemId } from "../configs/types";
import { countAllWaveItems, parseAsciiLevel } from "./level-parser";
import { SeededPRNG } from "./prng/seeded-prng";
import { doFootprintsOverlap } from "./rules";
import { type SessionState, createInitialSession, reduceSession } from "./session-reducer";

export interface SolverResult {
  readonly solvable: boolean;
  readonly solutionItemIds: readonly string[];
  readonly totalSteps: number;
  readonly visitedStates: number;
}

export interface ThreeModelWinStats {
  readonly totalItems: number;
  readonly distinctTypes: number;
  readonly noviceWinRate: number;
  readonly greedyWinRate: number;
  readonly tacticianWinRate: number;
  readonly weightedWinRate: number;
  readonly medianFailProgress: number;
}

export interface DifficultyAuditResult extends ThreeModelWinStats {
  readonly levelId: string;
  readonly solvable: boolean;
  readonly solutionSteps: number;
  readonly botWinRate: number;
}

type PlayerArchetype = "novice" | "greedy" | "tactician";

interface FastBoardGraph {
  readonly items: readonly DeskItem[];
  readonly itemBlockers: ReadonlyArray<readonly number[]>;
  readonly unblocksCount: readonly number[];
  readonly catBlockers: ReadonlyArray<readonly number[]>;
  readonly permanentlyBlocked: Uint8Array;
  readonly initialCatZzz: readonly number[];
}

function encodeItemBitmasks(
  items: readonly DeskItem[],
  indexById: ReadonlyMap<string, number>,
): string {
  const buckets = [0, 0, 0, 0, 0, 0];
  for (const item of items) {
    const idx = indexById.get(item.id) ?? 0;
    const slot = Math.min(5, Math.trunc(idx / 30));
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
  return `${state.waveIndex}:${maskPart}:${trayKey}:${catKey}:${state.sealedSlots}`;
}

function countTypeInTray(state: SessionState, itemType: ItemId): number {
  let count = 0;
  for (const slot of state.tray) {
    if (slot.itemType === itemType) count += 1;
  }
  return count;
}

function isBlockingLower(upper: DeskItem, lower: DeskItem): boolean {
  if (upper.id === lower.id) return false;
  if (upper.layer > lower.layer && doFootprintsOverlap(upper.hx, upper.hy, lower.hx, lower.hy)) {
    return true;
  }
  return (
    upper.layer === lower.layer &&
    upper.hx === lower.hx &&
    upper.hy === lower.hy &&
    (upper.folderDepth ?? 0) > (lower.folderDepth ?? 0)
  );
}

function scoreBoardNeighbors(state: SessionState, item: DeskItem): number {
  let unblocksCount = 0;
  let uncoveredSameType = 0;
  for (const other of state.desk.items) {
    if (other.id === item.id) continue;
    if (isBlockingLower(item, other)) unblocksCount += 1;
    if (other.itemType === item.itemType && state.floatingIds.has(other.id)) uncoveredSameType += 1;
  }
  const urgentBoost = (item.urgentSteps ?? 0) > 0 ? 120 : 0;
  return uncoveredSameType * 45 + unblocksCount * 26 + urgentBoost;
}

function scoreCandidateMove(state: SessionState, item: DeskItem): number {
  const countInTray = countTypeInTray(state, item.itemType);
  if (countInTray === 2) return 1200 + scoreBoardNeighbors(state, item);
  return countInTray * 150 + scoreBoardNeighbors(state, item) + item.layer * 8;
}

function findSafeExposedTripletLead(
  state: SessionState,
  sortedFloating: readonly DeskItem[],
): DeskItem | null {
  const exposedByType = new Map<ItemId, number>();
  for (const item of sortedFloating) {
    exposedByType.set(item.itemType, (exposedByType.get(item.itemType) ?? 0) + 1);
  }
  const maxSafe = state.trayCapacity - state.sealedSlots - 3;
  for (const item of sortedFloating) {
    const inTray = countTypeInTray(state, item.itemType);
    const exposed = exposedByType.get(item.itemType) ?? 0;
    const safeCapacity = inTray === 2 || state.tray.length - inTray <= maxSafe;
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

function searchDfsSingleWave(
  current: SessionState,
  targetWaveIndex: number,
  indexById: ReadonlyMap<string, number>,
  visited: Set<string>,
  maxVisited: number,
  solutionPath: string[],
): boolean {
  if (current.phase === "CLEARED" || current.waveIndex > targetWaveIndex) return true;
  if (current.phase === "BOX_FULL" || visited.size >= maxVisited) return false;

  const key = buildStateKey(current, indexById);
  if (visited.has(key)) return false;
  visited.add(key);

  for (const candidate of orderedCandidates(current)) {
    const next = reduceSession(current, { type: "TAP_ITEM", itemId: candidate.id }).state;
    solutionPath.push(candidate.id);
    if (searchDfsSingleWave(next, targetWaveIndex, indexById, visited, maxVisited, solutionPath)) {
      return true;
    }
    solutionPath.pop();
  }
  return false;
}

function buildWaveConfigSlice(config: AsciiLevelConfig, waveIdx: number): AsciiLevelConfig {
  const { extraWaves: _drop, ...single } = config;
  if (waveIdx === 0) return single;
  const extra = config.extraWaves?.[waveIdx - 1];
  return extra ? { ...single, layers: extra.layers, legend: extra.legend } : single;
}

export function solveLevel(config: AsciiLevelConfig, maxVisitedPerWave = 25_000): SolverResult {
  const totalWaves = 1 + (config.extraWaves?.length ?? 0);
  const fullPath: string[] = [];
  let totalVisited = 0;

  for (let w = 0; w < totalWaves; w += 1) {
    const sliceCfg = buildWaveConfigSlice(config, w);
    const initial = createInitialSession(sliceCfg);
    const indexById = new Map<string, number>();
    initial.desk.items.forEach((item, idx) => {
      indexById.set(item.id, idx);
    });

    const visited = new Set<string>();
    const wavePath: string[] = [];
    const ok = searchDfsSingleWave(initial, 0, indexById, visited, maxVisitedPerWave, wavePath);
    totalVisited += visited.size;
    if (!ok) {
      return {
        solvable: false,
        solutionItemIds: [],
        totalSteps: countAllWaveItems(config),
        visitedStates: totalVisited,
      };
    }
    fullPath.push(...wavePath);
  }

  return {
    solvable: true,
    solutionItemIds: fullPath,
    totalSteps: countAllWaveItems(config),
    visitedStates: totalVisited,
  };
}

function collectUpperCatIndices(target: DeskItem, cats: readonly DeskObstacle[]): number[] {
  const upperCats: number[] = [];
  cats.forEach((cat, idx) => {
    if (cat.layer > target.layer && doFootprintsOverlap(cat.hx, cat.hy, target.hx, target.hy)) {
      upperCats.push(idx);
    }
  });
  return upperCats;
}

function computeSingleItemBlockers(
  target: DeskItem,
  items: readonly DeskItem[],
  cats: readonly DeskObstacle[],
  permObs: readonly DeskObstacle[],
): {
  readonly upperItems: number[];
  readonly lowerCoveredCount: number;
  readonly upperCats: number[];
  readonly permBlocked: boolean;
} {
  const upperItems: number[] = [];
  let lowerCoveredCount = 0;
  items.forEach((other, idx) => {
    if (other.id === target.id) return;
    if (isBlockingLower(other, target)) upperItems.push(idx);
    if (isBlockingLower(target, other)) lowerCoveredCount += 1;
  });
  const upperCats = collectUpperCatIndices(target, cats);
  const permBlocked = permObs.some(
    (obs) => obs.layer > target.layer && doFootprintsOverlap(obs.hx, obs.hy, target.hx, target.hy),
  );
  return { upperItems, lowerCoveredCount, upperCats, permBlocked };
}

function buildFastBoardGraph(desk: DeskState): FastBoardGraph {
  const items = desk.items;
  const cats = desk.obstacles.filter((o) => o.kind === "sleeping_cat");
  const permObs = desk.obstacles.filter((o) => o.kind !== "sleeping_cat");
  const itemBlockers: number[][] = [];
  const unblocksCount: number[] = [];
  const catBlockers: number[][] = [];
  const permanentlyBlocked = new Uint8Array(items.length);

  items.forEach((target, idx) => {
    const res = computeSingleItemBlockers(target, items, cats, permObs);
    itemBlockers.push(res.upperItems);
    unblocksCount.push(res.lowerCoveredCount);
    catBlockers.push(res.upperCats);
    if (res.permBlocked) permanentlyBlocked[idx] = 1;
  });

  return {
    items,
    itemBlockers,
    unblocksCount,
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

function scoreSingleUnblockingCandidate(
  idx: number,
  graph: FastBoardGraph,
  boardCounts: ReadonlyMap<ItemId, number>,
): number {
  const item = graph.items[idx];
  if (!item) return 0;
  const same = boardCounts.get(item.itemType) ?? 0;
  const urg = item.urgentSteps !== null && item.urgentSteps !== undefined ? 18 : 0;
  return (graph.unblocksCount[idx] ?? 0) * 14 + same * 10 + item.layer * 3 + urg;
}

function pickBestUnblockingIndex(
  candidates: readonly number[],
  graph: FastBoardGraph,
  boardCounts: ReadonlyMap<ItemId, number>,
): number {
  let best = candidates[0] ?? 0;
  let bestScore = -1;
  for (const idx of candidates) {
    const score = scoreSingleUnblockingCandidate(idx, graph, boardCounts);
    if (score > bestScore) {
      bestScore = score;
      best = idx;
    }
  }
  return best;
}

function pickTacticianMove(
  uncovered: readonly number[],
  third: readonly number[],
  second: readonly number[],
  pairs: readonly number[],
  graph: FastBoardGraph,
  boardCounts: ReadonlyMap<ItemId, number>,
  trayLen: number,
  prng: SeededPRNG,
): number {
  if (third.length > 0) return pickBestUnblockingIndex(third, graph, boardCounts);
  if (second.length > 0) {
    const safePairs = second.filter(
      (idx) =>
        (boardCounts.get(graph.items[idx]?.itemType ?? "coffee_cup") ?? 0) >= 2 || trayLen <= 4,
    );
    if (safePairs.length > 0 && prng.nextFloat() < 0.92) {
      return pickBestUnblockingIndex(safePairs, graph, boardCounts);
    }
  }
  const pool = pairs.length > 0 && trayLen <= 4 ? pairs : second.length > 0 ? second : uncovered;
  return prng.nextFloat() < 0.88
    ? pickBestUnblockingIndex(pool, graph, boardCounts)
    : prng.pick(pool);
}

function pickCasualArchetypeMove(
  isGreedy: boolean,
  uncovered: readonly number[],
  third: readonly number[],
  second: readonly number[],
  pairs: readonly number[],
  prng: SeededPRNG,
): number {
  if (third.length > 0 && prng.nextFloat() < (isGreedy ? 0.96 : 0.82)) return prng.pick(third);
  if (second.length > 0 && prng.nextFloat() < (isGreedy ? 0.74 : 0.34)) return prng.pick(second);
  if (isGreedy && pairs.length > 0 && prng.nextFloat() < 0.56) return prng.pick(pairs);
  return prng.pick(uncovered);
}

function pickArchetypeMove(
  archetype: PlayerArchetype,
  uncovered: readonly number[],
  graph: FastBoardGraph,
  tray: readonly ItemId[],
  prng: SeededPRNG,
): number {
  const trayCounts = new Map<ItemId, number>();
  for (const t of tray) trayCounts.set(t, (trayCounts.get(t) ?? 0) + 1);
  const boardCounts = countIndexedTypes(uncovered, graph.items);
  const third = filterIndicesByCount(uncovered, graph.items, trayCounts, 2, true);
  const second = filterIndicesByCount(uncovered, graph.items, trayCounts, 1, true);
  const pairs = filterIndicesByCount(uncovered, graph.items, boardCounts, 2, false);

  if (archetype === "tactician") {
    return pickTacticianMove(
      uncovered,
      third,
      second,
      pairs,
      graph,
      boardCounts,
      tray.length,
      prng,
    );
  }

  return pickCasualArchetypeMove(archetype === "greedy", uncovered, third, second, pairs, prng);
}

function decrementPositiveCats(catZzz: Int16Array): void {
  for (let c = 0; c < catZzz.length; c += 1) {
    const cur = catZzz[c] ?? 0;
    if (cur > 0) catZzz[c] = cur - 1;
  }
}

function applyFastTrayTap(tray: ItemId[], tappedType: ItemId, catZzz: Int16Array): boolean {
  tray.push(tappedType);
  if (tray.filter((t) => t === tappedType).length < 3) return false;

  for (let i = tray.length - 1; i >= 0; i -= 1) {
    if (tray[i] === tappedType) tray.splice(i, 1);
  }
  decrementPositiveCats(catZzz);
  return true;
}

function simulateSingleGraphWave(
  graph: FastBoardGraph,
  archetype: PlayerArchetype,
  tray: ItemId[],
  prng: SeededPRNG,
): { readonly ok: boolean; readonly clearedDelta: number } {
  const waveItems = graph.items.length;
  const alive = new Uint8Array(waveItems);
  alive.fill(1);
  const catZzz = Int16Array.from(graph.initialCatZzz);
  let clearedDelta = 0;

  for (let step = 0; step < waveItems; step += 1) {
    const uncovered = collectUncoveredIndices(graph, alive, catZzz);
    if (uncovered.length === 0) return { ok: false, clearedDelta };
    const chosenIdx = pickArchetypeMove(archetype, uncovered, graph, tray, prng);
    alive[chosenIdx] = 0;
    const tappedType = graph.items[chosenIdx]?.itemType ?? "coffee_cup";
    if (applyFastTrayTap(tray, tappedType, catZzz)) {
      clearedDelta += 1;
    } else if (tray.length >= 7) {
      return { ok: false, clearedDelta };
    }
  }
  return { ok: true, clearedDelta };
}

function runFastWaveGame(
  graphs: readonly FastBoardGraph[],
  archetype: PlayerArchetype,
  seed: number,
  totalAllWaves: number,
): { readonly won: boolean; readonly clearedTriplets: number } {
  const prng = new SeededPRNG(seed);
  const tray: ItemId[] = [];
  let clearedTriplets = 0;

  for (const graph of graphs) {
    const waveOut = simulateSingleGraphWave(graph, archetype, tray, prng);
    clearedTriplets += waveOut.clearedDelta;
    if (!waveOut.ok) return { won: false, clearedTriplets };
  }
  return { won: clearedTriplets * 3 === totalAllWaves, clearedTriplets };
}

function measureArchetypeWinRate(
  graphs: readonly FastBoardGraph[],
  archetype: PlayerArchetype,
  levelIndex: number,
  totalItems: number,
  runs: number,
  failRatios?: number[],
): number {
  let wins = 0;
  const salt = archetype === "novice" ? 11 : archetype === "greedy" ? 37 : 73;
  for (let i = 1; i <= runs; i += 1) {
    const seed = (i * 2654435761 + (levelIndex + salt) * 97) >>> 0;
    const res = runFastWaveGame(graphs, archetype, seed, totalItems);
    if (res.won) {
      wins += 1;
    } else if (failRatios) {
      failRatios.push((res.clearedTriplets * 3) / Math.max(1, totalItems));
    }
  }
  return wins / Math.max(1, runs);
}

export function simulateBotWinStats(config: AsciiLevelConfig, runs = 200): ThreeModelWinStats {
  const totalWaves = 1 + (config.extraWaves?.length ?? 0);
  const graphs: FastBoardGraph[] = [];
  const allTypes = new Set<ItemId>();
  let totalItems = 0;

  for (let w = 0; w < totalWaves; w += 1) {
    const desk = parseAsciiLevel(config, w);
    graphs.push(buildFastBoardGraph(desk));
    totalItems += desk.items.length;
    for (const item of desk.items) allTypes.add(item.itemType);
  }

  const failRatios: number[] = [];
  const noviceWinRate = measureArchetypeWinRate(graphs, "novice", config.index, totalItems, runs);
  const greedyWinRate = measureArchetypeWinRate(
    graphs,
    "greedy",
    config.index,
    totalItems,
    runs,
    failRatios,
  );
  const tacticianWinRate = measureArchetypeWinRate(
    graphs,
    "tactician",
    config.index,
    totalItems,
    runs,
  );

  const weightedWinRate =
    Math.round((0.15 * noviceWinRate + 0.5 * greedyWinRate + 0.35 * tacticianWinRate) * 10000) /
    10000;

  failRatios.sort((a, b) => a - b);
  const medianFailProgress = failRatios[Math.floor(failRatios.length / 2)] ?? 1;

  return {
    totalItems,
    distinctTypes: allTypes.size,
    noviceWinRate,
    greedyWinRate,
    tacticianWinRate,
    weightedWinRate,
    medianFailProgress,
  };
}

export function auditLevelDifficulty(config: AsciiLevelConfig, runs = 200): DifficultyAuditResult {
  const solved = solveLevel(config);
  const stats = simulateBotWinStats(config, runs);

  return {
    levelId: config.id,
    ...stats,
    solvable: solved.solvable,
    solutionSteps: solved.totalSteps,
    botWinRate: stats.weightedWinRate,
  };
}
