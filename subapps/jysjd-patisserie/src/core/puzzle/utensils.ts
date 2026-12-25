/**
 * Five Chef Utensils + Platter Rescue. All operate on a PuzzleSession.
 *
 * Golden Whisk is TRAY-AWARE (fixes v9.0 `_i()` tray-blindness): it always leaves the
 * platter one legal pick away from a triplet clear whenever a free slot exists.
 */
import {
  type ChefUtensilId,
  PUZZLE_GEOMETRY_CONFIG,
  type PastryId,
  type UtensilAvailability,
} from "../../contracts/types";
import { type BoardEvent, type MutableTile, detachForUtensil, isOnBoard, refreshExposure } from "./board";
import { type PuzzleSession, UTENSIL_UNLOCK_STAGE } from "./session";

// -----------------------------------------------------------------------------
// Availability
// -----------------------------------------------------------------------------
function saucerFreeSpace(s: PuzzleSession): number {
  return s.saucers.reduce((acc, st) => acc + Math.max(0, s.perSaucerCapacity - st.length), 0);
}

function landedPlatterTiles(s: PuzzleSession): MutableTile[] {
  return s.platterTiles();
}

export function utensilBlockReason(s: PuzzleSession, u: ChefUtensilId): string | null {
  if (s.phase === "WON") return "STAGE_COMPLETE";
  const full = s.phase === "PLATTER_FULL";
  switch (u) {
    case "pastry_tongs":
      return s.canUndo() ? null : "NOTHING_TO_UNDO";
    case "silver_spatula":
      if (s.platter.length === 0) return "PLATTER_EMPTY";
      return saucerFreeSpace(s) > 0 ? null : "SAUCERS_FULL";
    case "golden_whisk":
      if (full) return "PLATTER_FULL";
      return s.remainingTiles() > s.platter.length ? null : "NOTHING_TO_SHUFFLE";
    case "piping_torch":
      return pickTargetSuit(s) === null ? "NOTHING_TO_SWEEP" : null;
    case "sidecar_saucer":
      return s.sidecarUsed || s.platterCapacity >= 8 ? "ALREADY_EXPANDED" : null;
  }
}

export function utensilAvailability(
  s: PuzzleSession,
  u: ChefUtensilId,
  inventoryCount: number,
  debugUnlockAll = false,
): UtensilAvailability {
  const unlockStage = UTENSIL_UNLOCK_STAGE[u];
  const unlocked = debugUnlockAll || s.spec.stageNumber >= unlockStage;
  const freeTrialActive = unlocked && s.spec.stageNumber === unlockStage && !s.freeTrialsUsed.has(u);
  const reason = unlocked ? utensilBlockReason(s, u) : "LOCKED";
  const hasCharge = inventoryCount > 0 || freeTrialActive;
  return {
    utensil: u,
    unlocked,
    unlockStage,
    usable: unlocked && hasCharge && reason === null,
    count: Math.max(0, inventoryCount),
    freeTrialActive,
    disabledReason: reason ?? (hasCharge ? null : "NO_CHARGES"),
  };
}

// -----------------------------------------------------------------------------
// Shared helpers
// -----------------------------------------------------------------------------
/** Highest platter count suit (earliest slot on tie); otherwise most-clickable suit. */
export function pickTargetSuit(s: PuzzleSession): PastryId | null {
  const counts = s.platterCounts();
  let best: PastryId | null = null;
  let bestN = 0;
  for (const t of s.platterTiles()) {
    const n = counts.get(t.pastryId) ?? 0;
    if (n > bestN) {
      best = t.pastryId;
      bestN = n;
    }
  }
  if (best !== null) return best;
  const tally = new Map<PastryId, number>();
  for (const t of s.board.tiles) {
    if (!isOnBoard(t) && t.zone !== "dispenser_reserve" && t.zone !== "cooling_saucer") continue;
    tally.set(t.pastryId, (tally.get(t.pastryId) ?? 0) + (t.isClickable ? 10 : 1));
  }
  for (const [pid, n] of tally) {
    if (n > bestN) {
      best = pid;
      bestN = n;
    }
  }
  return best;
}

function isOffPlatterPool(t: MutableTile): boolean {
  return isOnBoard(t) || t.zone === "dispenser_reserve" || t.zone === "cooling_saucer";
}

function isPickableNow(s: PuzzleSession, t: MutableTile): boolean {
  if (t.zone === "cooling_saucer") return s.saucerTopUids().includes(t.uid);
  return t.isClickable && t.ribbonPartnerUid === null;
}

function swapSuits(a: MutableTile, b: MutableTile): void {
  const p = a.pastryId;
  a.pastryId = b.pastryId;
  b.pastryId = p;
}

/** Off-platter tiles of `suit` that are NOT immediately pickable (buried donors), deepest first. */
function buriedDonors(s: PuzzleSession, suit: PastryId): MutableTile[] {
  return s.board.tiles
    .filter((t) => t.pastryId === suit && isOffPlatterPool(t) && !isPickableNow(s, t))
    .sort((a, b) => b.deltaZ - a.deltaZ);
}

// -----------------------------------------------------------------------------
// Utensil implementations
// -----------------------------------------------------------------------------
function moveToSaucers(s: PuzzleSession, maxTiles: number, force: boolean): number {
  const cap = force ? Number.POSITIVE_INFINITY : s.perSaucerCapacity;
  const tiles = landedPlatterTiles(s).slice(0, maxTiles);
  let moved = 0;
  for (const t of tiles) {
    const order = [0, 1, 2].sort((a, b) => (s.saucers[a]?.length ?? 0) - (s.saucers[b]?.length ?? 0));
    const target = order.find((i) => (s.saucers[i]?.length ?? 0) < cap);
    if (target === undefined) break;
    s.platter = s.platter.filter((u) => u !== t.uid);
    s.saucers[target as 0 | 1 | 2].push(t.uid);
    t.zone = "cooling_saucer";
    t.flightFromX = t.boardX;
    t.flightFromY = t.boardY;
    t.flightProgress = 0;
    moved += 1;
  }
  s.reindexPlatter();
  return moved;
}

function ensurePairInPlatter(s: PuzzleSession, target: PastryId): boolean {
  const counts = s.platterCounts();
  const single = s.platterTiles().find((t) => t.pastryId !== target && (counts.get(t.pastryId) ?? 0) === 1);
  const donor = buriedDonors(s, target)[0] ?? s.board.tiles.find((t) => t.pastryId === target && isOffPlatterPool(t));
  if (!single || !donor) return false;
  swapSuits(single, donor);
  s.reindexPlatter();
  return true;
}

function surfaceTargets(s: PuzzleSession, target: PastryId, need: number): number {
  const alreadyPickable = s.board.tiles.filter((t) => t.pastryId === target && isOffPlatterPool(t) && isPickableNow(s, t)).length;
  let missing = Math.max(0, need - alreadyPickable);
  const donors = buriedDonors(s, target);
  const surface = s.board.tiles
    .filter((t) => t.pastryId !== target && isPickableNow(s, t) && t.zone !== "cooling_saucer")
    .sort((a, b) => Number(a.obstacle !== "none") - Number(b.obstacle !== "none"));
  while (missing > 0) {
    const d = donors.shift();
    const e = surface.shift();
    if (!d || !e) break;
    swapSuits(d, e);
    missing -= 1;
  }
  return missing;
}

function pullDirectly(s: PuzzleSession, target: PastryId, count: number): void {
  const events: BoardEvent[] = [];
  const pool = s.board.tiles.filter((t) => t.pastryId === target && isOffPlatterPool(t)).slice(0, count);
  for (const t of pool) {
    s.saucers = s.saucers.map((st) => st.filter((u) => u !== t.uid)) as [number[], number[], number[]];
    detachForUtensil(s.board, t, events);
    t.zone = "board";
    s.moveToPlatter(t);
  }
  refreshExposure(s.board, events);
  s.emitBoardEvents(events);
  s.resolveMatches(true);
}

/** Tray-aware Golden Whisk. Returns true if the board was rearranged. */
export function applyGoldenWhisk(s: PuzzleSession): boolean {
  const target = pickTargetSuit(s);
  if (target === null) return false;
  const free = s.platterCapacity - s.platter.length;
  let c = s.platterCounts().get(target) ?? 0;
  if (c === 1 && free < 2 && ensurePairInPlatter(s, target)) c = 2;
  const need = 3 - c;
  const missing = surfaceTargets(s, target, need);
  if (missing > 0 && free >= missing) pullDirectly(s, target, missing);
  refreshExposure(s.board);
  return true;
}

function applyPipingTorch(s: PuzzleSession): boolean {
  const target = pickTargetSuit(s);
  if (target === null) return false;
  const inPlatter = s.platterTiles().filter((t) => t.pastryId === target);
  const need = Math.max(0, 3 - inPlatter.length);
  const pool = s.board.tiles
    .filter((t) => t.pastryId === target && isOffPlatterPool(t))
    .sort((a, b) => Number(isPickableNow(s, b)) - Number(isPickableNow(s, a)) || a.deltaZ - b.deltaZ)
    .slice(0, need);
  if (inPlatter.length + pool.length < 3) return false;
  const events: BoardEvent[] = [];
  for (const t of pool) {
    s.saucers = s.saucers.map((st) => st.filter((u) => u !== t.uid)) as [number[], number[], number[]];
    detachForUtensil(s.board, t, events);
    s.platter.push(t.uid);
  }
  s.reindexPlatter();
  const trio = s.platterTiles().filter((t) => t.pastryId === target).slice(0, 3);
  s.clearTriplet(trio, true);
  refreshExposure(s.board, events);
  s.emitBoardEvents(events);
  return true;
}

function applySidecar(s: PuzzleSession): boolean {
  if (s.sidecarUsed) return false;
  s.sidecarUsed = true;
  s.platterCapacity = PUZZLE_GEOMETRY_CONFIG.expandedPlatterCapacity;
  if (s.phase === "PLATTER_FULL") s.phase = "PLAYING";
  return true;
}

/**
 * Apply a utensil. Caller (controller) is responsible for charge accounting.
 * Returns true on success.
 */
export function applyUtensil(s: PuzzleSession, u: ChefUtensilId): boolean {
  if (utensilBlockReason(s, u) !== null) return false;
  let ok = false;
  switch (u) {
    case "pastry_tongs":
      ok = s.undoLastPick();
      break;
    case "silver_spatula":
      ok = moveToSaucers(s, 3, false) > 0;
      if (ok && s.phase === "PLATTER_FULL") s.phase = "PLAYING";
      break;
    case "golden_whisk":
      ok = applyGoldenWhisk(s);
      break;
    case "piping_torch":
      ok = applyPipingTorch(s);
      break;
    case "sidecar_saucer":
      ok = applySidecar(s);
      break;
  }
  if (!ok) return false;
  if (u !== "pastry_tongs") s.invalidateHistory();
  s.emit({ type: "utensil", utensil: u });
  s.checkTerminalStates();
  if (s.phase === "PLATTER_FULL" && s.platter.length < s.platterCapacity) s.phase = "PLAYING";
  return true;
}

/**
 * Silver Cloche Rescue (Daily Chef's Grace / spatula ticket / coins): forcibly moves
 * the 3 leftmost platter tiles onto the saucers, then applies a tray-aware whisk.
 */
export function rescuePlatter(s: PuzzleSession): boolean {
  if (s.phase !== "PLATTER_FULL") return false;
  moveToSaucers(s, 3, true);
  s.phase = "PLAYING";
  s.rescuesUsed += 1;
  applyGoldenWhisk(s);
  s.invalidateHistory();
  s.emit({ type: "rescued" });
  s.checkTerminalStates();
  return true;
}
