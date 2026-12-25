/**
 * Puzzle 2.0 session: porcelain platter, silver cooling saucers, triplet matching,
 * Flambé Rush Fever, undo history and snapshot projection. Pure & deterministic.
 */
import {
  CHEF_UTENSIL_IDS,
  type ChefUtensilId,
  type ClearingTripletAnim,
  FLAMBE_CONFIG,
  type ObstacleKind,
  PUZZLE_GEOMETRY_CONFIG,
  type PastryId,
  type PuzzlePhase,
  type PuzzleSessionSnapshot,
  type StageSpec,
  type UtensilAvailability,
} from "../../contracts/types";
import { SplitMix32 } from "../prng";
import {
  type BoardEvent,
  type BoardState,
  type MutableTile,
  applyBoardPickReactions,
  applyChefNudgeIfStuck,
  boardTileCount,
  cloneBoard,
  createBoard,
  isObstacleLocked,
  isOnBoard,
  meltSugarShells,
  refreshExposure,
  tileByUid,
} from "./board";

export type BlockedReason = "covered" | "obstacle" | "no_room" | "ribbon" | "not_playing";

export type PuzzleEvent =
  | { readonly type: "pick"; readonly uids: readonly number[]; readonly fromSaucer: boolean }
  | {
      readonly type: "blocked";
      readonly uid: number;
      readonly upperBlockerUids: readonly number[];
      readonly reason: BlockedReason;
    }
  | { readonly type: "land"; readonly uid: number; readonly slotIndex: number }
  | {
      readonly type: "triplet";
      readonly pastryId: PastryId;
      readonly slotIndices: readonly [number, number, number];
      readonly golden: boolean;
      readonly comboStep: number;
      readonly viaUtensil: boolean;
    }
  | { readonly type: "hitstop"; readonly ms: number }
  | { readonly type: "board"; readonly event: BoardEvent }
  | { readonly type: "flambe_ignite" }
  | { readonly type: "flambe_end" }
  | { readonly type: "utensil"; readonly utensil: ChefUtensilId }
  | { readonly type: "platter_full" }
  | { readonly type: "rescued" }
  | { readonly type: "won" };

export const UTENSIL_UNLOCK_STAGE: Readonly<Record<ChefUtensilId, number>> = {
  silver_spatula: 3,
  golden_whisk: 6,
  pastry_tongs: 10,
  piping_torch: 12,
  sidecar_saucer: 19,
};

const FLIGHT_SEC = 0.21;
const CLEAR_SEC = 0.29;
const INTRO_SEC = 0.45;

interface HistoryEntry {
  readonly board: BoardState;
  readonly platter: number[];
  readonly saucers: [number[], number[], number[]];
  readonly undoable: boolean;
}

interface MutableClearing {
  clearId: number;
  pastryId: PastryId;
  tileUids: [number, number, number];
  slotIndices: [number, number, number];
  isGoldenReserve: boolean;
  progress: number;
  viaUtensil: boolean;
}

interface MutableFlambe {
  comboCount: number;
  maxCombo: number;
  comboWindowRemainSec: number;
  active: boolean;
  remainSec: number;
  igniteCount: number;
}

export interface SessionOptions {
  readonly perSaucerCapacity?: number | undefined;
  readonly specialOrderTicketId?: string | null | undefined;
  readonly pairGlintHintEnabled?: boolean | undefined;
  readonly seenObstacleGuides?: readonly ObstacleKind[] | undefined;
}

export class PuzzleSession {
  readonly spec: StageSpec;
  readonly specialOrderTicketId: string | null;
  board: BoardState;
  platter: number[] = [];
  saucers: [number[], number[], number[]] = [[], [], []];
  platterCapacity: 7 | 8 = 7;
  perSaucerCapacity: number;
  phase: PuzzlePhase = "INTRO_DROP";
  elapsedSec = 0;
  pickStepCount = 0;
  rescuesUsed = 0;
  bonusCoinsEarned = 0;
  maxPlatterOccupancy = 0;
  sidecarUsed = false;
  pairGlintHintEnabled: boolean;
  activeObstacleGuide: ObstacleKind | null = null;
  readonly rng: SplitMix32;
  readonly harvestedNormal: Record<PastryId, number> = {};
  readonly harvestedGolden: Record<PastryId, number> = {};
  readonly flambe: MutableFlambe = {
    comboCount: 0,
    maxCombo: 0,
    comboWindowRemainSec: 0,
    active: false,
    remainSec: 0,
    igniteCount: 0,
  };
  readonly freeTrialsUsed = new Set<ChefUtensilId>();
  private clearings: MutableClearing[] = [];
  private clearIdCounter = 0;
  private history: HistoryEntry[] = [];
  private events: PuzzleEvent[] = [];

  constructor(spec: StageSpec, options: SessionOptions = {}) {
    this.spec = spec;
    this.specialOrderTicketId = options.specialOrderTicketId ?? null;
    this.perSaucerCapacity = options.perSaucerCapacity ?? PUZZLE_GEOMETRY_CONFIG.basePerSaucerCapacity;
    this.pairGlintHintEnabled = options.pairGlintHintEnabled ?? true;
    this.rng = new SplitMix32(spec.seed ^ 0x5bd1e995);
    this.board = createBoard(spec.slots, spec.assignedSuitPerSlot);
    const seen = new Set(options.seenObstacleGuides ?? []);
    const firstNew = this.board.tiles.find((t) => t.obstacle !== "none" && !seen.has(t.obstacle));
    this.activeObstacleGuide = firstNew ? normaliseGuideKind(firstNew.obstacle) : null;
  }

  // ---------------------------------------------------------------------------
  // Events
  // ---------------------------------------------------------------------------
  emit(e: PuzzleEvent): void {
    this.events.push(e);
  }

  emitBoardEvents(list: readonly BoardEvent[]): void {
    for (const e of list) this.events.push({ type: "board", event: e });
  }

  drainEvents(): PuzzleEvent[] {
    const out = this.events;
    this.events = [];
    return out;
  }

  // ---------------------------------------------------------------------------
  // Queries
  // ---------------------------------------------------------------------------
  isInteractive(): boolean {
    return this.phase === "PLAYING" || this.phase === "INTRO_DROP";
  }

  tile(uid: number): MutableTile | undefined {
    return tileByUid(this.board, uid);
  }

  platterTiles(): MutableTile[] {
    return this.platter.map((u) => this.tile(u)).filter((t): t is MutableTile => !!t);
  }

  saucerTileCount(): number {
    return this.saucers[0].length + this.saucers[1].length + this.saucers[2].length;
  }

  remainingTiles(): number {
    return boardTileCount(this.board) + this.platter.length + this.saucerTileCount();
  }

  platterCounts(): Map<PastryId, number> {
    const m = new Map<PastryId, number>();
    for (const t of this.platterTiles()) m.set(t.pastryId, (m.get(t.pastryId) ?? 0) + 1);
    return m;
  }

  saucerTopUids(): number[] {
    return this.saucers.map((s) => s[s.length - 1]).filter((u): u is number => u !== undefined);
  }

  // ---------------------------------------------------------------------------
  // Picking
  // ---------------------------------------------------------------------------
  private rejectBlocked(t: MutableTile): false {
    let reason: BlockedReason = "covered";
    if (t.isExposed && isObstacleLocked(t)) reason = "obstacle";
    else if (t.isExposed && t.ribbonPartnerUid !== null) reason = "ribbon";
    this.emit({ type: "blocked", uid: t.uid, upperBlockerUids: [...t.upperBlockerUids], reason });
    return false;
  }

  private resolvePickGroup(uid: number): { group: MutableTile[]; fromSaucer: number } | null {
    const saucerIdx = this.saucers.findIndex((s) => s[s.length - 1] === uid);
    const t = this.tile(uid);
    if (!t) return null;
    if (saucerIdx >= 0) return { group: [t], fromSaucer: saucerIdx };
    if (!isOnBoard(t) || !t.isClickable) {
      this.rejectBlocked(t);
      return null;
    }
    const partner = t.ribbonPartnerUid !== null ? this.tile(t.ribbonPartnerUid) : undefined;
    const group = partner && isOnBoard(partner) ? [t, partner] : [t];
    return { group, fromSaucer: -1 };
  }

  pickTile(uid: number): boolean {
    if (!this.isInteractive()) {
      this.emit({ type: "blocked", uid, upperBlockerUids: [], reason: "not_playing" });
      return false;
    }
    const resolved = this.resolvePickGroup(uid);
    if (!resolved) return false;
    const { group, fromSaucer } = resolved;
    if (this.platter.length + group.length > this.platterCapacity) {
      this.emit({ type: "blocked", uid, upperBlockerUids: [], reason: "no_room" });
      return false;
    }
    const undoable = group.every(
      (t) => t.spawnedFromDispenserUid === null && t.obstacle !== "copper_flip_mold",
    );
    this.pushHistory(undoable);
    if (fromSaucer >= 0) this.saucers[fromSaucer as 0 | 1 | 2].pop();
    for (const t of group) this.moveToPlatter(t);
    this.emit({ type: "pick", uids: group.map((t) => t.uid), fromSaucer: fromSaucer >= 0 });
    const boardPicked = fromSaucer >= 0 ? [] : group;
    this.afterPick(boardPicked);
    return true;
  }

  moveToPlatter(t: MutableTile): void {
    t.flightFromX = t.boardX;
    t.flightFromY = t.boardY;
    t.flightProgress = 0;
    t.zone = "platter";
    t.saucerIndex = -1;
    t.saucerStackDepth = 0;
    if (t.ribbonPartnerUid !== null) {
      const p = this.tile(t.ribbonPartnerUid);
      if (p) p.ribbonPartnerUid = null;
      t.ribbonPartnerUid = null;
    }
    let insertAt = this.platter.length;
    for (let i = this.platter.length - 1; i >= 0; i -= 1) {
      if (this.tile(this.platter[i] as number)?.pastryId === t.pastryId) {
        insertAt = i + 1;
        break;
      }
    }
    this.platter.splice(insertAt, 0, t.uid);
    this.reindexPlatter();
  }

  reindexPlatter(): void {
    this.platter.forEach((u, i) => {
      const t = this.tile(u);
      if (t) t.platterSlotIndex = i;
    });
    this.saucers.forEach((stack, si) => {
      stack.forEach((u, depth) => {
        const t = this.tile(u);
        if (!t) return;
        t.saucerIndex = si as 0 | 1 | 2;
        t.saucerStackDepth = depth;
        t.platterSlotIndex = -1;
      });
    });
  }

  /** Board reactions + oven timers + matching + win/full checks after any pick-like move. */
  afterPick(boardPicked: readonly MutableTile[]): void {
    this.pickStepCount += 1;
    const boardEvents: BoardEvent[] = [];
    applyBoardPickReactions(this.board, boardPicked, boardEvents);
    this.tickPlatterOvenTimers(boardEvents);
    this.emitBoardEvents(boardEvents);
    this.resolveMatches(false);
    this.maxPlatterOccupancy = Math.max(this.maxPlatterOccupancy, this.platter.length);
    this.checkTerminalStates();
  }

  private tickPlatterOvenTimers(events: BoardEvent[]): void {
    for (const t of this.platterTiles()) {
      if (t.ovenTimerTicksLeft === null || t.ovenTimerTicksLeft <= 0) continue;
      t.ovenTimerTicksLeft -= 1;
      if (t.ovenTimerTicksLeft === 0) {
        events.push({ detail: "oven_expired", obstacle: "oven_timer_glaze", uid: t.uid });
      }
    }
  }

  // ---------------------------------------------------------------------------
  // Matching & Flambé
  // ---------------------------------------------------------------------------
  resolveMatches(viaUtensil: boolean): void {
    for (;;) {
      const counts = this.platterCounts();
      let target: PastryId | null = null;
      for (const [pid, n] of counts) {
        if (n >= 3) {
          target = pid;
          break;
        }
      }
      if (target === null) return;
      const trio = this.platterTiles()
        .filter((t) => t.pastryId === target)
        .slice(0, 3);
      this.clearTriplet(trio, viaUtensil);
    }
  }

  clearTriplet(trio: readonly MutableTile[], viaUtensil: boolean): void {
    if (trio.length !== 3) return;
    const pastryId = (trio[0] as MutableTile).pastryId;
    const slots = trio.map((t) => Math.max(0, t.platterSlotIndex)) as [number, number, number];
    const oven = trio.some((t) => t.ovenTimerTicksLeft !== null && t.ovenTimerTicksLeft > 0);
    const golden = this.flambe.active || oven;
    const uids = new Set(trio.map((t) => t.uid));
    this.platter = this.platter.filter((u) => !uids.has(u));
    for (const t of trio) {
      t.zone = "clearing";
      t.isGoldenReserve = golden;
      t.flightProgress = 1;
    }
    const bucket = golden ? this.harvestedGolden : this.harvestedNormal;
    bucket[pastryId] = (bucket[pastryId] ?? 0) + 3;
    this.clearIdCounter += 1;
    this.clearings.push({
      clearId: this.clearIdCounter,
      pastryId,
      tileUids: trio.map((t) => t.uid) as [number, number, number],
      slotIndices: slots,
      isGoldenReserve: golden,
      progress: 0,
      viaUtensil,
    });
    this.reindexPlatter();
    this.invalidateHistory();
    const comboStep = this.bumpCombo(oven);
    this.emit({ type: "triplet", pastryId, slotIndices: slots, golden, comboStep, viaUtensil });
    this.emit({ type: "hitstop", ms: this.flambe.active ? 24 : 32 });
    if (this.flambe.active) {
      const ev: BoardEvent[] = [];
      meltSugarShells(this.board, FLAMBE_CONFIG.sugarShellExtraMeltPerMatch, ev);
      refreshExposure(this.board, ev);
      this.emitBoardEvents(ev);
    }
  }

  private bumpCombo(ovenBonus: boolean): number {
    const f = this.flambe;
    f.comboCount = f.comboWindowRemainSec > 0 ? f.comboCount + 1 : 1;
    f.comboWindowRemainSec = FLAMBE_CONFIG.comboWindowSec;
    f.maxCombo = Math.max(f.maxCombo, f.comboCount);
    if (f.comboCount >= 2) this.bonusCoinsEarned += (f.comboCount - 1) * 5;
    const ignite = f.comboCount >= FLAMBE_CONFIG.igniteComboThreshold || (ovenBonus && f.comboCount >= 4);
    if (f.active) {
      f.remainSec = Math.min(FLAMBE_CONFIG.maxDurationSec, f.remainSec + FLAMBE_CONFIG.extendPerMatchSec);
    } else if (ignite) {
      f.active = true;
      f.remainSec = FLAMBE_CONFIG.initialDurationSec;
      f.igniteCount += 1;
      this.emit({ type: "flambe_ignite" });
    }
    return Math.min(FLAMBE_CONFIG.celestaScaleSteps, f.comboCount);
  }

  checkTerminalStates(): void {
    if (this.remainingTiles() === 0) {
      this.phase = "WON";
      this.emit({ type: "won" });
      return;
    }
    if (this.platter.length >= this.platterCapacity) {
      this.phase = "PLATTER_FULL";
      this.flambe.comboCount = 0;
      this.flambe.comboWindowRemainSec = 0;
      this.emit({ type: "platter_full" });
      return;
    }
    const ev: BoardEvent[] = [];
    if (applyChefNudgeIfStuck(this.board, this.saucerTileCount() > 0, ev)) this.emitBoardEvents(ev);
  }

  // ---------------------------------------------------------------------------
  // History / Undo support
  // ---------------------------------------------------------------------------
  private pushHistory(undoable: boolean): void {
    this.history.push({
      board: cloneBoard(this.board),
      platter: [...this.platter],
      saucers: [[...this.saucers[0]], [...this.saucers[1]], [...this.saucers[2]]],
      undoable,
    });
    if (this.history.length > 24) this.history.shift();
  }

  /** Any triplet clear or utensil invalidates undo of earlier picks. */
  invalidateHistory(): void {
    this.history = [];
  }

  canUndo(): boolean {
    const last = this.history[this.history.length - 1];
    return !!last && last.undoable && this.isInteractive();
  }

  undoLastPick(): boolean {
    if (!this.canUndo()) return false;
    const last = this.history.pop() as HistoryEntry;
    this.board = last.board;
    this.platter = last.platter;
    this.saucers = last.saucers;
    this.pickStepCount = Math.max(0, this.pickStepCount - 1);
    this.reindexPlatter();
    refreshExposure(this.board);
    return true;
  }

  // ---------------------------------------------------------------------------
  // Time
  // ---------------------------------------------------------------------------
  tick(dtSec: number): void {
    const dt = Math.max(0, Math.min(0.1, dtSec));
    this.elapsedSec += dt;
    if (this.phase === "INTRO_DROP" && this.elapsedSec >= INTRO_SEC) this.phase = "PLAYING";
    this.tickFlights(dt);
    this.tickClearings(dt);
    this.tickFlambe(dt);
  }

  private tickFlights(dt: number): void {
    for (const t of this.platterTiles()) {
      if (t.flightProgress >= 1) continue;
      t.flightProgress = Math.min(1, t.flightProgress + dt / FLIGHT_SEC);
      if (t.flightProgress >= 1) this.emit({ type: "land", uid: t.uid, slotIndex: t.platterSlotIndex });
    }
  }

  private tickClearings(dt: number): void {
    for (const c of this.clearings) c.progress = Math.min(1, c.progress + dt / CLEAR_SEC);
    const done = this.clearings.filter((c) => c.progress >= 1);
    for (const c of done) {
      for (const u of c.tileUids) {
        const t = this.tile(u);
        if (t) t.zone = "cleared";
      }
    }
    this.clearings = this.clearings.filter((c) => c.progress < 1);
  }

  private tickFlambe(dt: number): void {
    const f = this.flambe;
    if (f.comboWindowRemainSec > 0) {
      f.comboWindowRemainSec = Math.max(0, f.comboWindowRemainSec - dt);
      if (f.comboWindowRemainSec === 0 && !f.active) f.comboCount = 0;
    }
    if (!f.active) return;
    f.remainSec = Math.max(0, f.remainSec - dt);
    if (f.remainSec === 0) {
      f.active = false;
      f.comboCount = 0;
      this.emit({ type: "flambe_end" });
    }
  }

  // ---------------------------------------------------------------------------
  // Snapshot projection
  // ---------------------------------------------------------------------------
  matchingHintUids(): number[] {
    if (!this.pairGlintHintEnabled || this.platter.length !== this.platterCapacity - 1) return [];
    const counts = this.platterCounts();
    const out: number[] = [];
    for (const t of this.board.tiles) {
      if (t.isClickable && t.ribbonPartnerUid === null && counts.get(t.pastryId) === 2) out.push(t.uid);
    }
    for (const u of this.saucerTopUids()) {
      const t = this.tile(u);
      if (t && counts.get(t.pastryId) === 2) out.push(u);
    }
    return out;
  }

  gaugePressure(): number {
    const f = this.flambe;
    if (f.active) return Math.min(1, 0.6 + (0.4 * f.remainSec) / FLAMBE_CONFIG.maxDurationSec);
    const windowFrac = f.comboWindowRemainSec / FLAMBE_CONFIG.comboWindowSec;
    return Math.min(0.95, (f.comboCount / FLAMBE_CONFIG.igniteComboThreshold) * (0.4 + 0.6 * windowFrac));
  }

  activeClearing(): ClearingTripletAnim | null {
    const c = this.clearings[this.clearings.length - 1];
    if (!c) return null;
    return { ...c, tileUids: [...c.tileUids], slotIndices: [...c.slotIndices] } as ClearingTripletAnim;
  }

  snapshot(availability: (u: ChefUtensilId) => UtensilAvailability): PuzzleSessionSnapshot {
    const utensils = {} as Record<ChefUtensilId, UtensilAvailability>;
    for (const u of CHEF_UTENSIL_IDS) utensils[u] = availability(u);
    const f = this.flambe;
    return {
      stageNumber: this.spec.stageNumber,
      topologySlug: this.spec.topologySlug,
      topologyTitleZh: this.spec.topologyTitleZh,
      seed: this.spec.seed,
      isCriticRushClimax: this.spec.isCriticRushClimax,
      specialOrderTicketId: this.specialOrderTicketId,
      phase: this.phase,
      elapsedSec: this.elapsedSec,
      pickStepCount: this.pickStepCount,
      totalTiles: this.spec.slots.length,
      remainingTiles: this.remainingTiles(),
      platterCapacity: this.platterCapacity,
      perSaucerCapacity: this.perSaucerCapacity,
      rescuesUsed: this.rescuesUsed,
      tiles: this.board.tiles.filter((t) => t.zone !== "cleared" && t.zone !== "dispenser_reserve"),
      platterTileUids: [...this.platter],
      saucerStacks: [[...this.saucers[0]], [...this.saucers[1]], [...this.saucers[2]]],
      turntables: this.board.turntables.map((r) => ({ ...r })),
      cloches: this.board.cloches.map((c) => ({ ...c })),
      coffrets: this.board.coffrets.map((c) => ({ ...c })),
      activeClearing: this.activeClearing(),
      flambe: {
        comboCount: f.comboCount,
        maxCombo: f.maxCombo,
        comboWindowRemainSec: f.comboWindowRemainSec,
        active: f.active,
        remainSec: f.remainSec,
        gaugePressure: this.gaugePressure(),
      },
      harvestedNormalByPastry: { ...this.harvestedNormal },
      harvestedGoldenByPastry: { ...this.harvestedGolden },
      bonusCoinsEarned: this.bonusCoinsEarned,
      utensils,
      matchingHintTileUids: this.matchingHintUids(),
      activeObstacleGuide: this.activeObstacleGuide,
    };
  }
}

function normaliseGuideKind(kind: ObstacleKind): ObstacleKind {
  return kind === "silver_cloche" ? "brass_key" : kind;
}
