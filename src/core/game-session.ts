import type { LevelConfig, SessionTelemetrySnapshot } from "../../configs/types";
import { buildDeterministicBoard, shuffleRemainingTiles } from "./director/crisis-director";
import { SeededPRNG } from "./prng/seeded-prng";
import {
  type BoardBounds,
  type BoardTile,
  type SlideCheckResult,
  evaluateTileSlide
} from "./topology/slide-topology";
import { type ArrivalCommitResult, TrayMachine, type TraySlotEntry } from "./tray/tray-machine";

export type SessionPhase = "PLAYING" | "CRISIS_REVIVE" | "WON" | "ABANDONED";

export interface TapOutcome {
  readonly accepted: boolean;
  readonly slideCheck: SlideCheckResult;
  readonly targetSlotIndex: number;
  readonly shiftedFromIndex: number;
  readonly fingerGuideActive: boolean;
}

export interface SessionInitOptions {
  readonly config: LevelConfig;
  readonly seed: number;
  readonly bounds?: BoardBounds;
  readonly priorCumulativeActiveMs?: number;
}

const DEFAULT_BOUNDS: BoardBounds = { width: 560, height: 640 };
const THREE_MINUTES_MS = 180_000;

export class GameSession {
  private readonly config: LevelConfig;
  private readonly bounds: BoardBounds;
  private readonly prng: SeededPRNG;
  private readonly tray = new TrayMachine();
  private readonly initialTileMap = new Map<string, BoardTile>();
  private activeTiles: BoardTile[] = [];
  private holdingDock: BoardTile[] = [];
  private phase: SessionPhase = "PLAYING";
  private totalTileCount = 0;
  private clearedTileCount = 0;
  private validTapCount = 0;
  private firstCrisisRatio: number | null = null;
  private elapsedMs = 0;
  private readonly priorActiveMs: number;
  private rewardedStatus: SessionTelemetrySnapshot["rewardedAdStatus"] = "NONE";
  private readonly replayLog: string[] = [];

  public constructor(options: Readonly<SessionInitOptions>) {
    this.config = options.config;
    this.bounds = options.bounds ?? DEFAULT_BOUNDS;
    this.priorActiveMs = options.priorCumulativeActiveMs ?? 0;
    this.prng = new SeededPRNG((options.config.baseSeed ^ options.seed) >>> 0);

    const built = buildDeterministicBoard({
      config: options.config,
      seed: options.seed,
      bounds: this.bounds
    });
    this.activeTiles = [...built.tiles];
    this.totalTileCount = built.tiles.length;
    for (const tile of built.tiles) {
      this.initialTileMap.set(tile.id, tile);
    }
  }

  public getPhase(): SessionPhase {
    return this.phase;
  }

  public getActiveTiles(): readonly BoardTile[] {
    return [...this.activeTiles];
  }

  public getHoldingDock(): readonly BoardTile[] {
    return [...this.holdingDock];
  }

  public getTraySlots(): readonly TraySlotEntry[] {
    return this.tray.getSlots();
  }

  public getTrayCapacity(): number {
    return this.tray.getCapacity();
  }

  public getProgressRatio(): number {
    return this.totalTileCount === 0 ? 1 : this.clearedTileCount / this.totalTileCount;
  }

  public isFingerGuideVisible(): boolean {
    return (
      this.config.levelId === 1 &&
      this.validTapCount < this.config.zeroTextFingerGuideTaps
    );
  }

  public tickElapsed(deltaMs: number): void {
    if (this.phase === "PLAYING" && deltaMs > 0) {
      this.elapsedMs += deltaMs;
    }
  }

  public previewTile(tileId: string): SlideCheckResult {
    const docked = this.holdingDock.find((t) => t.id === tileId);
    if (docked) {
      return { canSlide: true, reason: "CLEAR", blockerIds: [], clearancePx: 120 };
    }
    return evaluateTileSlide(tileId, this.activeTiles, this.bounds);
  }

  public tapTile(tileId: string): TapOutcome {
    if (this.phase !== "PLAYING") {
      return {
        accepted: false,
        slideCheck: { canSlide: false, reason: "NOT_FOUND", blockerIds: [], clearancePx: 0 },
        targetSlotIndex: -1,
        shiftedFromIndex: -1,
        fingerGuideActive: this.isFingerGuideVisible()
      };
    }

    const dockedIdx = this.holdingDock.findIndex((t) => t.id === tileId);
    const dockedTile = dockedIdx >= 0 ? this.holdingDock[dockedIdx] : undefined;
    if (dockedTile) {
      const reserved = this.tray.reserveSlot({
        tileId: dockedTile.id,
        itemType: dockedTile.itemType
      });
      if (!reserved.accepted) {
        return {
          accepted: false,
          slideCheck: { canSlide: true, reason: "CLEAR", blockerIds: [], clearancePx: 0 },
          targetSlotIndex: -1,
          shiftedFromIndex: -1,
          fingerGuideActive: this.isFingerGuideVisible()
        };
      }
      this.holdingDock.splice(dockedIdx, 1);
      this.validTapCount += 1;
      this.replayLog.push(`DOCK:${tileId}`);
      return {
        accepted: true,
        slideCheck: { canSlide: true, reason: "CLEAR", blockerIds: [], clearancePx: 120 },
        targetSlotIndex: reserved.targetIndex,
        shiftedFromIndex: reserved.shiftedFromIndex,
        fingerGuideActive: this.isFingerGuideVisible()
      };
    }

    const check = evaluateTileSlide(tileId, this.activeTiles, this.bounds);
    if (!check.canSlide) {
      return {
        accepted: false,
        slideCheck: check,
        targetSlotIndex: -1,
        shiftedFromIndex: -1,
        fingerGuideActive: this.isFingerGuideVisible()
      };
    }

    const target = this.activeTiles.find((t) => t.id === tileId);
    if (!target) {
      return {
        accepted: false,
        slideCheck: check,
        targetSlotIndex: -1,
        shiftedFromIndex: -1,
        fingerGuideActive: this.isFingerGuideVisible()
      };
    }

    const reserved = this.tray.reserveSlot({ tileId: target.id, itemType: target.itemType });
    if (!reserved.accepted) {
      return {
        accepted: false,
        slideCheck: check,
        targetSlotIndex: -1,
        shiftedFromIndex: -1,
        fingerGuideActive: this.isFingerGuideVisible()
      };
    }

    this.activeTiles = this.activeTiles.filter((t) => t.id !== tileId);
    this.validTapCount += 1;
    this.replayLog.push(`TAP:${tileId}`);

    return {
      accepted: true,
      slideCheck: check,
      targetSlotIndex: reserved.targetIndex,
      shiftedFromIndex: reserved.shiftedFromIndex,
      fingerGuideActive: this.isFingerGuideVisible()
    };
  }

  public completeFlight(tileId: string): ArrivalCommitResult {
    const commit = this.tray.commitArrival(tileId);
    if (commit.eliminatedTileIds.length > 0) {
      this.clearedTileCount += commit.eliminatedTileIds.length;
    }
    if (commit.isCrisisZone && this.firstCrisisRatio === null) {
      this.firstCrisisRatio = this.getProgressRatio();
    }
    if (
      this.activeTiles.length === 0 &&
      this.holdingDock.length === 0 &&
      this.tray.getSlots().length === 0
    ) {
      this.phase = "WON";
    } else if (commit.isDeadlocked) {
      this.phase = "CRISIS_REVIVE";
    }
    return commit;
  }

  public applyUndo(): BoardTile | null {
    if (this.phase !== "PLAYING") {
      return null;
    }
    const popped = this.tray.popLastLanded();
    if (!popped) {
      return null;
    }
    const original = this.initialTileMap.get(popped.tileId);
    if (!original) {
      return null;
    }
    this.activeTiles.push(original);
    this.replayLog.push(`UNDO:${original.id}`);
    return original;
  }

  public applyShuffle(): readonly BoardTile[] {
    this.activeTiles = shuffleRemainingTiles(this.activeTiles, this.prng, this.bounds);
    this.replayLog.push("SHUFFLE");
    return this.getActiveTiles();
  }

  public applyExtraSlot(adSource: "COMPLETED" | "NO_FILL_FREE_FALLBACK"): boolean {
    const unlocked = this.tray.unlockExtraSlot();
    if (unlocked) {
      this.rewardedStatus = adSource;
      if (this.phase === "CRISIS_REVIVE") {
        this.phase = "PLAYING";
      }
      this.replayLog.push("EXTRA_SLOT");
    }
    return unlocked;
  }

  public applyRevive(adSource: "COMPLETED" | "NO_FILL_FREE_FALLBACK"): readonly BoardTile[] {
    const evicted = this.tray.evictForRevive(3);
    const restored: BoardTile[] = [];
    for (const item of evicted) {
      const origin = this.initialTileMap.get(item.tileId);
      if (origin) {
        this.holdingDock.push({ ...origin, itemType: item.itemType });
        restored.push(origin);
      }
    }
    this.rewardedStatus = adSource;
    this.phase = "PLAYING";
    this.replayLog.push("REVIVE");
    return restored;
  }

  public abandonSession(): void {
    this.phase = "ABANDONED";
    if (this.rewardedStatus === "NONE") {
      this.rewardedStatus = "CANCELLED";
    }
  }

  public getReplayLog(): readonly string[] {
    return [...this.replayLog];
  }

  public exportTelemetry(): SessionTelemetrySnapshot {
    return {
      levelId: this.config.levelId,
      elapsedMs: this.elapsedMs,
      threeMinActiveReached: this.priorActiveMs + this.elapsedMs >= THREE_MINUTES_MS,
      firstCrisisProgressRatio: this.firstCrisisRatio,
      rewardedAdStatus: this.rewardedStatus
    };
  }
}
