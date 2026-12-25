/**
 * Pure board mechanics: occlusion DAG, 4-tier Delta-Z, obstacle reactions.
 * Suit-agnostic (never inspects `pastryId` for rules) so the level generator can
 * simulate pick-feasibility independently from suit assignment.
 */
import {
  type BlueprintSlotSpec,
  type DeltaZTier,
  type ObstacleKind,
  PUZZLE_GEOMETRY_CONFIG,
  type PuzzleTileState,
  type TileZone,
} from "../../contracts/types";

export type MutableTile = { -readonly [K in keyof PuzzleTileState]: PuzzleTileState[K] };

export interface MutableTurntable {
  groupId: number;
  centerX: number;
  centerY: number;
  radiusLogical: number;
  layer: number;
  slotCount: 4 | 6;
  currentAngleDeg: number;
}

export interface MutableCloche {
  groupId: number;
  centerX: number;
  centerY: number;
  layer: number;
  locked: boolean;
}

export interface MutableCoffret {
  groupId: number;
  centerX: number;
  centerY: number;
  layer: number;
  gridSize: 2 | 3;
  lidOpen: boolean;
  cleared: boolean;
}

export interface BoardState {
  tiles: MutableTile[];
  turntables: MutableTurntable[];
  cloches: MutableCloche[];
  coffrets: MutableCoffret[];
  pickStep: number;
  /** For each tile index, indices of static higher-layer tiles that may occlude it. */
  readonly staticBlockers: readonly (readonly number[])[];
  /** Indices of tiles whose position moves (turntable ring tiles). */
  readonly dynamicIdx: readonly number[];
  readonly uidToIndex: ReadonlyMap<number, number>;
}

export type BoardEventDetail =
  | "shell_crack"
  | "shell_shatter"
  | "ribbon_untie"
  | "veil_puff"
  | "cloche_lift"
  | "coffret_open"
  | "turntable_turn"
  | "mold_flip"
  | "linen_toggle"
  | "dispenser_pop"
  | "oven_expired"
  | "chef_nudge";

export interface BoardEvent {
  readonly detail: BoardEventDetail;
  readonly obstacle: ObstacleKind;
  readonly uid: number;
}

const W = PUZZLE_GEOMETRY_CONFIG.tileLogicalWidth;
const H = PUZZLE_GEOMETRY_CONFIG.tileLogicalHeight;
const INSET = PUZZLE_GEOMETRY_CONFIG.occlusionInsetLogicalPx;
const ADJ_X = W * 1.5;
const ADJ_Y = H * 1.5;

export const ACTIVE_BOARD_ZONES: ReadonlySet<TileZone> = new Set<TileZone>([
  "board",
  "coffret_inner",
]);

export function isOnBoard(t: PuzzleTileState): boolean {
  return ACTIVE_BOARD_ZONES.has(t.zone);
}

export function tilesOverlap(a: PuzzleTileState, b: PuzzleTileState): boolean {
  const limX = ((a.spanCols + b.spanCols) * W) / 2 - INSET * 2;
  const limY = ((a.spanRows + b.spanRows) * H) / 2 - INSET * 2;
  return Math.abs(a.boardX - b.boardX) < limX && Math.abs(a.boardY - b.boardY) < limY;
}

export function isAdjacent(a: PuzzleTileState, b: PuzzleTileState): boolean {
  return (
    a.uid !== b.uid && Math.abs(a.boardX - b.boardX) <= ADJ_X && Math.abs(a.boardY - b.boardY) <= ADJ_Y
  );
}

function blankTile(uid: number, slot: BlueprintSlotSpec, pastryId: number, z: number): MutableTile {
  return {
    uid,
    pastryId,
    layer: slot.layer,
    zOrder: z,
    boardX: slot.x,
    boardY: slot.y,
    spanCols: 1,
    spanRows: 1,
    zone: "board",
    isExposed: false,
    isClickable: false,
    deltaZ: 3,
    upperBlockerUids: [],
    obstacle: slot.obstacle,
    sugarShellHitsLeft: slot.obstacle === "sugar_shell" ? 3 : 0,
    ribbonPartnerUid: null,
    sugarVeilHitsLeft: slot.obstacle === "sugar_veil" ? 2 : 0,
    clocheGroupId: null,
    clocheLocked: false,
    linenClosed: slot.obstacle === "linen_cloth" ? z % 2 === 1 : false,
    dispenserRemaining: 0,
    spawnedFromDispenserUid: null,
    coffretGroupId: null,
    coffretSize: null,
    coffretLidOpen: false,
    turntableGroupId: null,
    turntableSlotCount: null,
    turntableAngleDeg: 0,
    moldFaceDown: slot.obstacle === "copper_flip_mold",
    hasEverFlippedMold: false,
    ovenTimerTicksLeft: slot.obstacle === "oven_timer_glaze" ? 6 : null,
    isGoldenReserve: false,
    saucerIndex: -1,
    saucerStackDepth: 0,
    platterSlotIndex: -1,
    flightProgress: 1,
    flightFromX: slot.x,
    flightFromY: slot.y,
  };
}

function groupSlots(
  slots: readonly BlueprintSlotSpec[],
  kind: ObstacleKind,
): Map<number, number[]> {
  const groups = new Map<number, number[]>();
  slots.forEach((s, i) => {
    if (s.obstacle !== kind || s.groupId === undefined) return;
    const list = groups.get(s.groupId) ?? [];
    list.push(i);
    groups.set(s.groupId, list);
  });
  return groups;
}

function centroid(tiles: readonly MutableTile[]): { x: number; y: number } {
  let x = 0;
  let y = 0;
  for (const t of tiles) {
    x += t.boardX;
    y += t.boardY;
  }
  const n = Math.max(1, tiles.length);
  return { x: x / n, y: y / n };
}

function setupDispensers(slots: readonly BlueprintSlotSpec[], tiles: MutableTile[]): void {
  for (const idxs of groupSlots(slots, "kraft_dispenser").values()) {
    const head = tiles[idxs[0] as number] as MutableTile;
    head.dispenserRemaining = idxs.length - 1;
    head.spawnedFromDispenserUid = head.uid;
    idxs.slice(1).forEach((i) => {
      const t = tiles[i] as MutableTile;
      t.zone = "dispenser_reserve";
      t.spawnedFromDispenserUid = head.uid;
      t.boardX = head.boardX;
      t.boardY = head.boardY;
      t.layer = head.layer;
    });
  }
}

function setupCloches(
  slots: readonly BlueprintSlotSpec[],
  tiles: MutableTile[],
  cloches: MutableCloche[],
): void {
  for (const [gid, idxs] of groupSlots(slots, "silver_cloche")) {
    const group = idxs.map((i) => tiles[i] as MutableTile);
    for (const t of group) {
      t.clocheGroupId = gid;
      t.clocheLocked = true;
    }
    const c = centroid(group);
    cloches.push({ groupId: gid, centerX: c.x, centerY: c.y, layer: group[0]?.layer ?? 0, locked: true });
  }
  for (const [gid, idxs] of groupSlots(slots, "brass_key")) {
    for (const i of idxs) (tiles[i] as MutableTile).clocheGroupId = gid;
  }
}

function setupCoffrets(
  slots: readonly BlueprintSlotSpec[],
  tiles: MutableTile[],
  coffrets: MutableCoffret[],
): void {
  for (const [gid, idxs] of groupSlots(slots, "macaron_coffret")) {
    const group = idxs.map((i) => tiles[i] as MutableTile);
    const size: 2 | 3 = slots[idxs[0] as number]?.gridSize === 3 ? 3 : 2;
    for (const t of group) {
      t.zone = "coffret_inner";
      t.coffretGroupId = gid;
      t.coffretSize = size;
    }
    const c = centroid(group);
    const layer = group[0]?.layer ?? 0;
    coffrets.push({ groupId: gid, centerX: c.x, centerY: c.y, layer, gridSize: size, lidOpen: false, cleared: false });
  }
}

function setupTurntables(
  slots: readonly BlueprintSlotSpec[],
  tiles: MutableTile[],
  rings: MutableTurntable[],
): void {
  for (const [gid, idxs] of groupSlots(slots, "rotating_stand")) {
    const group = idxs.map((i) => tiles[i] as MutableTile);
    const n: 4 | 6 = slots[idxs[0] as number]?.slotCount === 6 ? 6 : 4;
    const c = centroid(group);
    let radius = 0;
    for (const t of group) {
      radius = Math.max(radius, Math.hypot(t.boardX - c.x, t.boardY - c.y));
      t.turntableGroupId = gid;
      t.turntableSlotCount = n;
      t.turntableAngleDeg = (Math.atan2(t.boardY - c.y, t.boardX - c.x) * 180) / Math.PI;
    }
    rings.push({
      groupId: gid,
      centerX: c.x,
      centerY: c.y,
      radiusLogical: radius,
      layer: group[0]?.layer ?? 0,
      slotCount: n,
      currentAngleDeg: 0,
    });
  }
}

function setupRibbons(slots: readonly BlueprintSlotSpec[], tiles: MutableTile[]): void {
  for (const idxs of groupSlots(slots, "satin_ribbon").values()) {
    if (idxs.length !== 2) continue;
    const a = tiles[idxs[0] as number] as MutableTile;
    const b = tiles[idxs[1] as number] as MutableTile;
    a.ribbonPartnerUid = b.uid;
    b.ribbonPartnerUid = a.uid;
  }
}

function computeStaticBlockers(tiles: readonly MutableTile[], dynamic: ReadonlySet<number>): number[][] {
  return tiles.map((t, i) => {
    if (dynamic.has(i)) return [];
    const list: number[] = [];
    tiles.forEach((o, j) => {
      if (j === i || dynamic.has(j) || o.layer <= t.layer) return;
      if (tilesOverlap(o, t)) list.push(j);
    });
    return list;
  });
}

/**
 * Materialise a blueprint + suit assignment into a fresh board.
 * `assigned[i]` is the pastry id of `slots[i]`.
 */
export function createBoard(
  slots: readonly BlueprintSlotSpec[],
  assigned: readonly number[],
): BoardState {
  const tiles = slots.map((s, i) => blankTile(i + 1, s, assigned[i] ?? 1, i));
  const turntables: MutableTurntable[] = [];
  const cloches: MutableCloche[] = [];
  const coffrets: MutableCoffret[] = [];
  setupDispensers(slots, tiles);
  setupCloches(slots, tiles, cloches);
  setupCoffrets(slots, tiles, coffrets);
  setupTurntables(slots, tiles, turntables);
  setupRibbons(slots, tiles);
  const dynamicIdx: number[] = [];
  tiles.forEach((t, i) => {
    if (t.turntableGroupId !== null) dynamicIdx.push(i);
  });
  const dynSet = new Set(dynamicIdx);
  const uidToIndex = new Map<number, number>();
  tiles.forEach((t, i) => uidToIndex.set(t.uid, i));
  const board: BoardState = {
    tiles,
    turntables,
    cloches,
    coffrets,
    pickStep: 0,
    staticBlockers: computeStaticBlockers(tiles, dynSet),
    dynamicIdx,
    uidToIndex,
  };
  refreshExposure(board);
  return board;
}

export function cloneBoard(board: BoardState): BoardState {
  return {
    tiles: board.tiles.map((t) => ({ ...t, upperBlockerUids: [...t.upperBlockerUids] })),
    turntables: board.turntables.map((r) => ({ ...r })),
    cloches: board.cloches.map((c) => ({ ...c })),
    coffrets: board.coffrets.map((c) => ({ ...c })),
    pickStep: board.pickStep,
    staticBlockers: board.staticBlockers,
    dynamicIdx: board.dynamicIdx,
    uidToIndex: board.uidToIndex,
  };
}

export function tileByUid(board: BoardState, uid: number): MutableTile | undefined {
  const idx = board.uidToIndex.get(uid);
  return idx === undefined ? undefined : board.tiles[idx];
}

function collectBlockers(board: BoardState, i: number): MutableTile[] {
  const t = board.tiles[i] as MutableTile;
  const out: MutableTile[] = [];
  for (const j of board.staticBlockers[i] ?? []) {
    const o = board.tiles[j] as MutableTile;
    if (isOnBoard(o)) out.push(o);
  }
  const tIsDynamic = t.turntableGroupId !== null;
  const candidates = tIsDynamic ? board.tiles : board.dynamicIdx.map((j) => board.tiles[j] as MutableTile);
  for (const o of candidates) {
    if (o.uid === t.uid || !isOnBoard(o) || o.layer <= t.layer) continue;
    if (!tIsDynamic && o.turntableGroupId === null) continue;
    if (tilesOverlap(o, t)) out.push(o);
  }
  return out;
}

export function isObstacleLocked(t: PuzzleTileState): boolean {
  return (
    t.sugarShellHitsLeft > 0 ||
    t.sugarVeilHitsLeft > 0 ||
    t.clocheLocked ||
    t.linenClosed ||
    t.moldFaceDown ||
    (t.zone === "coffret_inner" && !t.coffretLidOpen)
  );
}

function updateCoffretLids(board: BoardState, events: BoardEvent[]): void {
  for (const box of board.coffrets) {
    const inner = board.tiles.filter((t) => t.coffretGroupId === box.groupId);
    box.cleared = inner.every((t) => !isOnBoard(t));
    if (box.lidOpen) continue;
    const halfW = (box.gridSize * W) / 2;
    const halfH = (box.gridSize * H) / 2;
    const covered = board.tiles.some(
      (o) =>
        isOnBoard(o) &&
        o.layer > box.layer &&
        Math.abs(o.boardX - box.centerX) < halfW + W / 2 - INSET * 2 &&
        Math.abs(o.boardY - box.centerY) < halfH + H / 2 - INSET * 2,
    );
    if (covered) continue;
    box.lidOpen = true;
    for (const t of inner) t.coffretLidOpen = true;
    events.push({ detail: "coffret_open", obstacle: "macaron_coffret", uid: inner[0]?.uid ?? 0 });
  }
}

function resolveRibbonClickable(board: BoardState): void {
  for (const t of board.tiles) {
    if (!t.isClickable || t.ribbonPartnerUid === null) continue;
    const p = tileByUid(board, t.ribbonPartnerUid);
    const partnerOk = !!p && isOnBoard(p) && p.isExposed && !isObstacleLocked(p);
    if (!partnerOk) t.isClickable = false;
  }
}

/** Recompute exposure, clickability and 4-tier Delta-Z for every tile. */
export function refreshExposure(board: BoardState, events: BoardEvent[] = []): void {
  updateCoffretLids(board, events);
  const order = board.tiles
    .map((_, i) => i)
    .sort((a, b) => (board.tiles[b]?.layer ?? 0) - (board.tiles[a]?.layer ?? 0));
  for (const i of order) {
    const t = board.tiles[i] as MutableTile;
    if (!isOnBoard(t)) {
      t.isExposed = false;
      t.isClickable = false;
      t.upperBlockerUids = [];
      continue;
    }
    const blockers = collectBlockers(board, i);
    t.upperBlockerUids = blockers.map((b) => b.uid);
    t.isExposed = blockers.length === 0;
    let dz = 0;
    for (const b of blockers) dz = Math.max(dz, b.deltaZ + 1);
    t.deltaZ = Math.min(3, dz) as DeltaZTier;
    t.isClickable = t.isExposed && !isObstacleLocked(t);
  }
  resolveRibbonClickable(board);
}

function popDispenser(board: BoardState, head: MutableTile, events: BoardEvent[]): void {
  const groupId = head.spawnedFromDispenserUid;
  if (groupId === null) return;
  const next = board.tiles
    .filter((t) => t.zone === "dispenser_reserve" && t.spawnedFromDispenserUid === groupId)
    .sort((a, b) => a.zOrder - b.zOrder)[0];
  if (!next) return;
  next.zone = "board";
  next.obstacle = "kraft_dispenser";
  next.dispenserRemaining = Math.max(0, head.dispenserRemaining - 1);
  next.boardX = head.boardX;
  next.boardY = head.boardY;
  events.push({ detail: "dispenser_pop", obstacle: "kraft_dispenser", uid: next.uid });
}

function unlockCloche(board: BoardState, groupId: number, events: BoardEvent[]): void {
  const dome = board.cloches.find((c) => c.groupId === groupId);
  if (!dome || !dome.locked) return;
  dome.locked = false;
  for (const t of board.tiles) if (t.clocheGroupId === groupId) t.clocheLocked = false;
  events.push({ detail: "cloche_lift", obstacle: "silver_cloche", uid: groupId });
}

function applyVeils(board: BoardState, picked: readonly MutableTile[], events: BoardEvent[]): void {
  for (const t of board.tiles) {
    if (t.sugarVeilHitsLeft <= 0 || !isOnBoard(t)) continue;
    const hits = picked.filter((p) => p.layer === t.layer && isAdjacent(p, t)).length;
    if (hits === 0) continue;
    t.sugarVeilHitsLeft = Math.max(0, t.sugarVeilHitsLeft - hits);
    if (t.sugarVeilHitsLeft === 0) events.push({ detail: "veil_puff", obstacle: "sugar_veil", uid: t.uid });
  }
}

export function meltSugarShells(board: BoardState, amount: number, events: BoardEvent[]): void {
  for (const t of board.tiles) {
    if (t.sugarShellHitsLeft <= 0 || !isOnBoard(t) || !t.isExposed) continue;
    t.sugarShellHitsLeft = Math.max(0, t.sugarShellHitsLeft - amount);
    const detail = t.sugarShellHitsLeft === 0 ? "shell_shatter" : "shell_crack";
    events.push({ detail, obstacle: "sugar_shell", uid: t.uid });
  }
}

function toggleLinenAndMolds(board: BoardState, picked: readonly MutableTile[], events: BoardEvent[]): void {
  let linenToggled = false;
  for (const t of board.tiles) {
    if (!isOnBoard(t)) continue;
    if (t.obstacle === "linen_cloth") {
      t.linenClosed = !t.linenClosed;
      linenToggled = true;
    }
    if (t.obstacle === "copper_flip_mold" && picked.some((p) => isAdjacent(p, t))) {
      t.moldFaceDown = !t.moldFaceDown;
      t.hasEverFlippedMold = true;
      events.push({ detail: "mold_flip", obstacle: "copper_flip_mold", uid: t.uid });
    }
  }
  if (linenToggled) events.push({ detail: "linen_toggle", obstacle: "linen_cloth", uid: 0 });
}

export function rotateTurntables(board: BoardState, events: BoardEvent[]): void {
  for (const ring of board.turntables) {
    const members = board.tiles.filter((t) => t.turntableGroupId === ring.groupId && isOnBoard(t));
    if (members.length === 0) continue;
    const step = 360 / ring.slotCount;
    ring.currentAngleDeg = (ring.currentAngleDeg + step) % 360;
    for (const t of members) {
      t.turntableAngleDeg = (t.turntableAngleDeg + step) % 360;
      const rad = (t.turntableAngleDeg * Math.PI) / 180;
      t.boardX = ring.centerX + Math.cos(rad) * ring.radiusLogical;
      t.boardY = ring.centerY + Math.sin(rad) * ring.radiusLogical;
    }
    events.push({ detail: "turntable_turn", obstacle: "rotating_stand", uid: ring.groupId });
  }
}

/** Tick exposed board oven timers (platter timers are ticked by the session). */
function tickBoardOvenTimers(board: BoardState, events: BoardEvent[]): void {
  for (const t of board.tiles) {
    if (t.ovenTimerTicksLeft === null || t.ovenTimerTicksLeft <= 0) continue;
    if (!isOnBoard(t) || !t.isExposed) continue;
    t.ovenTimerTicksLeft -= 1;
    if (t.ovenTimerTicksLeft === 0) events.push({ detail: "oven_expired", obstacle: "oven_timer_glaze", uid: t.uid });
  }
}

/**
 * Apply all suit-agnostic board consequences of removing `picked` from the board.
 * Caller must already have moved `picked` tiles out of active board zones.
 */
export function applyBoardPickReactions(
  board: BoardState,
  picked: readonly MutableTile[],
  events: BoardEvent[],
): void {
  board.pickStep += 1;
  for (const p of picked) {
    if (p.obstacle === "kraft_dispenser") popDispenser(board, p, events);
    if (p.obstacle === "brass_key" && p.clocheGroupId !== null) unlockCloche(board, p.clocheGroupId, events);
    if (p.ribbonPartnerUid !== null) events.push({ detail: "ribbon_untie", obstacle: "satin_ribbon", uid: p.uid });
  }
  applyVeils(board, picked, events);
  toggleLinenAndMolds(board, picked, events);
  rotateTurntables(board, events);
  refreshExposure(board, events);
  meltSugarShells(board, 1, events);
  tickBoardOvenTimers(board, events);
  refreshExposure(board, events);
}

/**
 * Remove a tile from the board without counting as a pick (utensil sweep): unlinks ribbons
 * and promotes the next Kraft Dispenser reserve if the removed tile was a dispenser head.
 */
export function detachForUtensil(board: BoardState, t: MutableTile, events: BoardEvent[]): void {
  const wasHead = t.zone === "board" && t.obstacle === "kraft_dispenser";
  if (t.zone === "dispenser_reserve") {
    const head = board.tiles.find(
      (o) => o.zone === "board" && o.obstacle === "kraft_dispenser" && o.spawnedFromDispenserUid === t.spawnedFromDispenserUid,
    );
    if (head) head.dispenserRemaining = Math.max(0, head.dispenserRemaining - 1);
  }
  if (t.ribbonPartnerUid !== null) {
    const p = tileByUid(board, t.ribbonPartnerUid);
    if (p) p.ribbonPartnerUid = null;
    t.ribbonPartnerUid = null;
  }
  t.zone = "platter";
  if (wasHead) popDispenser(board, t, events);
}

export function boardTileCount(board: BoardState): number {
  let n = 0;
  for (const t of board.tiles) if (isOnBoard(t) || t.zone === "dispenser_reserve") n += 1;
  return n;
}

export function clickableTiles(board: BoardState): MutableTile[] {
  return board.tiles.filter((t) => t.isClickable);
}

/**
 * Safety net (never needed by generated witnesses): if the board still holds tiles
 * but nothing is clickable, gently release obstacle locks on exposed tiles.
 */
export function applyChefNudgeIfStuck(board: BoardState, hasSaucerTiles: boolean, events: BoardEvent[]): boolean {
  if (hasSaucerTiles || boardTileCount(board) === 0 || clickableTiles(board).length > 0) return false;
  for (const t of board.tiles) {
    if (!isOnBoard(t) || !t.isExposed) continue;
    t.linenClosed = false;
    t.moldFaceDown = false;
    t.sugarShellHitsLeft = 0;
    t.sugarVeilHitsLeft = 0;
  }
  refreshExposure(board, events);
  if (clickableTiles(board).length === 0) {
    for (const t of board.tiles) if (isOnBoard(t) && t.isExposed) t.clocheLocked = false;
    refreshExposure(board, events);
  }
  events.push({ detail: "chef_nudge", obstacle: "none", uid: 0 });
  return true;
}
