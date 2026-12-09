import type { AsciiLevelConfig, DeskItem, ItemId } from "../configs/types";
import { SeededPRNG } from "./prng/seeded-prng";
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

function buildStateKey(state: SessionState, indexById: ReadonlyMap<string, number>): string {
  let maskLo = 0;
  let maskHi = 0;
  for (const item of state.desk.items) {
    const idx = indexById.get(item.id) ?? 0;
    if (idx < 30) {
      maskLo |= 1 << idx;
    } else {
      maskHi |= 1 << (idx - 30);
    }
  }
  const catKey = state.desk.obstacles
    .filter((obs) => obs.kind === "sleeping_cat")
    .map((obs) => obs.remainingZzz)
    .join(",");
  const trayKey = state.tray.map((slot) => slot.itemType.slice(0, 3)).join("");
  return `${maskHi.toString(36)}:${maskLo.toString(36)}:${trayKey}:${catKey}`;
}

function scoreCandidateMove(state: SessionState, item: DeskItem): number {
  let countInTray = 0;
  for (const slot of state.tray) {
    if (slot.itemType === item.itemType) countInTray += 1;
  }
  if (countInTray === 2) return 1000;

  let unblocksCount = 0;
  for (const other of state.desk.items) {
    if (other.id === item.id) continue;
    const sameRow = other.row === item.row;
    const sameCol = other.col === item.col;
    if (sameRow || sameCol) unblocksCount += 1;
  }

  return countInTray * 120 + unblocksCount * 15;
}

function orderedCandidates(state: SessionState): DeskItem[] {
  const floating = state.desk.items.filter((item) => state.floatingIds.has(item.id));
  floating.sort((a, b) => scoreCandidateMove(state, b) - scoreCandidateMove(state, a));

  const instantFinish = floating.find((item) => {
    let c = 0;
    for (const s of state.tray) {
      if (s.itemType === item.itemType) c += 1;
    }
    return c === 2;
  });

  return instantFinish ? [instantFinish] : floating;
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

export function solveLevel(config: AsciiLevelConfig, maxVisited = 45_000): SolverResult {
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

function pickCasualBotMove(state: SessionState, prng: SeededPRNG): DeskItem | null {
  const floating = state.desk.items.filter((item) => state.floatingIds.has(item.id));
  if (floating.length === 0) return null;

  const trayCounts = new Map<ItemId, number>();
  for (const slot of state.tray) {
    trayCounts.set(slot.itemType, (trayCounts.get(slot.itemType) ?? 0) + 1);
  }

  const completeTriplet = floating.filter((item) => (trayCounts.get(item.itemType) ?? 0) === 2);
  if (completeTriplet.length > 0 && prng.nextFloat() < 0.96) {
    return prng.pick(completeTriplet);
  }

  const pairBuilders = floating.filter((item) => (trayCounts.get(item.itemType) ?? 0) === 1);
  if (pairBuilders.length > 0 && state.tray.length >= 3 && prng.nextFloat() < 0.58) {
    return prng.pick(pairBuilders);
  }

  return prng.pick(floating);
}

function runSingleBotSimulation(initial: SessionState, seed: number): SessionState {
  const prng = new SeededPRNG(seed);
  let session = initial;
  for (let guard = 0; guard < 120 && session.phase === "PLAYING"; guard += 1) {
    const chosen = pickCasualBotMove(session, prng);
    if (!chosen) break;
    session = reduceSession(session, { type: "TAP_ITEM", itemId: chosen.id }).state;
  }
  return session;
}

export function auditLevelDifficulty(config: AsciiLevelConfig, runs = 400): DifficultyAuditResult {
  const solved = solveLevel(config);
  const initial = createInitialSession(config);
  const distinctTypes = new Set(initial.desk.items.map((item) => item.itemType)).size;

  let wins = 0;
  const failRatios: number[] = [];

  for (let i = 1; i <= runs; i += 1) {
    const seed = (i * 2654435761 + (config.index + 11) * 97) >>> 0;
    const ended = runSingleBotSimulation(initial, seed);
    if (ended.phase === "CLEARED") {
      wins += 1;
    } else {
      failRatios.push((ended.clearedTriplets * 3) / Math.max(1, ended.totalItems));
    }
  }

  failRatios.sort((a, b) => a - b);
  const medianFailProgress = failRatios[Math.floor(failRatios.length / 2)] ?? 1;

  return {
    levelId: config.id,
    totalItems: initial.totalItems,
    distinctTypes,
    solvable: solved.solvable,
    solutionSteps: solved.totalSteps,
    botWinRate: wins / runs,
    medianFailProgress,
  };
}
