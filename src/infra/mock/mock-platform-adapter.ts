import type { AudioCueId, BgmMood, SaveV2 } from "../../configs/types";
import {
  LEGACY_V1_SAVE_KEY,
  SAVE_SLOT_A_KEY,
  SAVE_SLOT_B_KEY,
  resolveDualSlotLoad,
  wrapSaveEnvelope,
} from "../../core/save";
import type {
  IPlatformAdapter,
  LogLevel,
  RewardedAdResult,
  WindowMetrics,
} from "../interfaces/platform-adapter";

export interface MockAdapterOptions {
  readonly simulateAdMode?: "COMPLETE" | "NO_FILL" | "EARLY_CLOSE";
  readonly isDesktopWide?: boolean;
  readonly initialStorage?: Readonly<Record<string, string>>;
}

const VIBRATE_COOLDOWN_MS = 80;

export class MockPlatformAdapter implements IPlatformAdapter {
  private readonly storage = new Map<string, string>();
  private adMode: "COMPLETE" | "NO_FILL" | "EARLY_CLOSE";
  private readonly isDesktopWide: boolean;
  private lastVibrateMs = -1000;
  private vibrateTriggeredCount = 0;
  private activeAdListenerCount = 0;
  private adCreateCallCount = 0;
  private adSingletonCreated = false;
  private currentSeq = 0;
  private audioUnlocked = false;
  private bgmActive = false;
  private currentBgmMood: BgmMood = "calm";
  private readonly playedCues: AudioCueId[] = [];
  private readonly reportedEvents: string[] = [];

  public constructor(options?: Readonly<MockAdapterOptions>) {
    this.adMode = options?.simulateAdMode ?? "COMPLETE";
    this.isDesktopWide = options?.isDesktopWide ?? false;
    if (options?.initialStorage) {
      for (const [k, v] of Object.entries(options.initialStorage)) {
        this.storage.set(k, v);
      }
    }
  }

  public setAdMode(mode: "COMPLETE" | "NO_FILL" | "EARLY_CLOSE"): void {
    this.adMode = mode;
  }

  public injectRawKey(key: string, value: string): void {
    this.storage.set(key, value);
  }

  public readRawKey(key: string): string {
    return this.storage.get(key) ?? "";
  }

  public getVibrateTriggeredCount(): number {
    return this.vibrateTriggeredCount;
  }

  public getActiveAdListenerCount(): number {
    return this.activeAdListenerCount;
  }

  public getAdCreateCallCount(): number {
    return this.adCreateCallCount;
  }

  public getPlayedCues(): readonly AudioCueId[] {
    return [...this.playedCues];
  }

  public isBgmRunning(): boolean {
    return this.bgmActive;
  }

  public getCurrentBgmMood(): BgmMood {
    return this.currentBgmMood;
  }

  public loadSave(): SaveV2 {
    const resolved = resolveDualSlotLoad(
      this.readRawKey(SAVE_SLOT_A_KEY),
      this.readRawKey(SAVE_SLOT_B_KEY),
      this.readRawKey(LEGACY_V1_SAVE_KEY),
    );
    this.currentSeq = resolved.seq;
    return resolved.save;
  }

  public writeSave(save: Readonly<SaveV2>): boolean {
    if (!save.bgmEnabled) {
      this.bgmActive = false;
    }
    this.currentSeq += 1;
    const key = this.currentSeq % 2 === 1 ? SAVE_SLOT_A_KEY : SAVE_SLOT_B_KEY;
    this.storage.set(key, wrapSaveEnvelope(save, this.currentSeq));
    return true;
  }

  public getWindowMetrics(): WindowMetrics {
    if (this.isDesktopWide) {
      return {
        windowWidth: 1280,
        windowHeight: 800,
        pixelRatio: 2,
        safeArea: { left: 0, top: 0, width: 1280, height: 800, right: 1280, bottom: 800 },
        capsuleRect: { left: 1180, top: 12, width: 87, height: 32, right: 1267, bottom: 44 },
        isDesktopWide: true,
      };
    }
    return {
      windowWidth: 390,
      windowHeight: 844,
      pixelRatio: 2,
      safeArea: { left: 0, top: 47, width: 390, height: 763, right: 390, bottom: 810 },
      capsuleRect: { left: 293, top: 51, width: 87, height: 32, right: 380, bottom: 83 },
      isDesktopWide: false,
    };
  }

  public prefersReducedMotion(): boolean {
    return this.loadSave().reducedMotion;
  }

  public vibrateLight(nowMs: number): boolean {
    if (nowMs - this.lastVibrateMs < VIBRATE_COOLDOWN_MS) return false;
    if (!this.loadSave().vibrationEnabled) return false;
    this.lastVibrateMs = nowMs;
    this.vibrateTriggeredCount += 1;
    return true;
  }

  public unlockAudio(): void {
    this.audioUnlocked = true;
  }

  public pumpBgm(_ducked: boolean, mood: BgmMood = "calm"): void {
    this.currentBgmMood = mood;
    this.bgmActive = this.audioUnlocked && this.loadSave().bgmEnabled;
  }

  public playCue(cueId: AudioCueId, _comboStep = 0): void {
    if (this.loadSave().soundEnabled) {
      this.playedCues.push(cueId);
    }
  }

  public async requestRewardedAd(todayIsoDate: string): Promise<RewardedAdResult> {
    if (!this.adSingletonCreated) {
      this.adSingletonCreated = true;
      this.adCreateCallCount += 1;
    }
    this.activeAdListenerCount += 2;
    try {
      if (this.adMode === "COMPLETE") {
        return { granted: true, source: "COMPLETED" };
      }
      if (this.adMode === "EARLY_CLOSE") {
        return { granted: false, reason: "USER_CLOSED_EARLY" };
      }
      const save = this.loadSave();
      const used = save.lastFreeFallbackDate === todayIsoDate ? save.freeFallbackUsedCount : 0;
      if (used >= 1) {
        return { granted: false, reason: "QUOTA_EXHAUSTED" };
      }
      this.writeSave({
        ...save,
        lastFreeFallbackDate: todayIsoDate,
        freeFallbackUsedCount: used + 1,
      });
      return { granted: true, source: "NO_FILL_FREE_FALLBACK" };
    } finally {
      this.activeAdListenerCount -= 2;
    }
  }

  public shareProgress(_title: string): void {}

  public reportEvent(
    eventName: string,
    _payload?: Readonly<Record<string, number | string | boolean | null>>,
  ): void {
    this.reportedEvents.push(eventName);
  }

  public log(
    _level: LogLevel,
    event: string,
    _payload?: Readonly<Record<string, number | string | boolean | null>>,
  ): void {
    this.reportedEvents.push(event);
  }
}
