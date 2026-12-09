import type { AudioCueConfig, PlayerSaveData } from "../../configs/types";
import {
  CURRENT_SAVE_SCHEMA_VERSION,
  type IPlatformAdapter,
  type LogLevel,
  type RewardedAdResult,
  type WindowMetrics,
  createDefaultSaveData
} from "../interfaces/platform-adapter";

export interface MockAdapterOptions {
  readonly simulateAdMode?: "COMPLETE" | "NO_FILL" | "EARLY_CLOSE";
  readonly isDesktopWide?: boolean;
  readonly rawCorruptedStorage?: string;
}

const VIBRATE_COOLDOWN_MS = 80;

export class MockPlatformAdapter implements IPlatformAdapter {
  private rawStorage = "";
  private adMode: "COMPLETE" | "NO_FILL" | "EARLY_CLOSE";
  private readonly isDesktopWide: boolean;
  private lastVibrateMs = -1000;
  private vibrateTriggeredCount = 0;
  private activeAdListenerCount = 0;
  private adCreateCallCount = 0;
  private adSingletonCreated = false;
  private readonly playedCues: string[] = [];

  public constructor(options?: Readonly<MockAdapterOptions>) {
    this.adMode = options?.simulateAdMode ?? "COMPLETE";
    this.isDesktopWide = options?.isDesktopWide ?? false;
    if (options?.rawCorruptedStorage !== undefined) {
      this.rawStorage = options.rawCorruptedStorage;
    }
  }

  public setAdMode(mode: "COMPLETE" | "NO_FILL" | "EARLY_CLOSE"): void {
    this.adMode = mode;
  }

  public injectRawStorage(raw: string): void {
    this.rawStorage = raw;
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

  public loadPlayerSave(): PlayerSaveData {
    const fallback = createDefaultSaveData();
    if (!this.rawStorage) {
      return fallback;
    }
    try {
      const parsed = JSON.parse(this.rawStorage) as Partial<PlayerSaveData>;
      const rescuedLevel =
        typeof parsed.highestUnlockedLevel === "number" && parsed.highestUnlockedLevel >= 1
          ? Math.trunc(parsed.highestUnlockedLevel)
          : 1;
      if (parsed.schemaVersion !== CURRENT_SAVE_SCHEMA_VERSION || !parsed.clearedTripletsByItem) {
        return { ...fallback, highestUnlockedLevel: rescuedLevel };
      }
      return { ...fallback, ...parsed, highestUnlockedLevel: rescuedLevel };
    } catch {
      return fallback;
    }
  }

  public savePlayerSave(data: Readonly<PlayerSaveData>): boolean {
    this.rawStorage = JSON.stringify(data);
    return true;
  }

  public getWindowMetrics(): WindowMetrics {
    if (this.isDesktopWide) {
      return {
        windowWidth: 1280,
        windowHeight: 800,
        safeArea: { left: 0, top: 0, width: 1280, height: 800, right: 1280, bottom: 800 },
        capsuleRect: { left: 1180, top: 12, width: 87, height: 32, right: 1267, bottom: 44 },
        isDesktopWide: true
      };
    }
    return {
      windowWidth: 390,
      windowHeight: 844,
      safeArea: { left: 0, top: 47, width: 390, height: 763, right: 390, bottom: 810 },
      capsuleRect: { left: 293, top: 51, width: 87, height: 32, right: 380, bottom: 83 },
      isDesktopWide: false
    };
  }

  public vibrateTap(nowMs: number): boolean {
    if (nowMs - this.lastVibrateMs < VIBRATE_COOLDOWN_MS) {
      return false;
    }
    this.lastVibrateMs = nowMs;
    this.vibrateTriggeredCount += 1;
    return true;
  }

  public playAudioCue(cueId: AudioCueConfig["cueId"], _pitchScale = 1): void {
    this.playedCues.push(cueId);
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
      const save = this.loadPlayerSave();
      const used = save.lastFreeFallbackDate === todayIsoDate ? save.freeFallbackUsedCount : 0;
      if (used >= 1) {
        return { granted: false, reason: "QUOTA_EXHAUSTED" };
      }
      this.savePlayerSave({
        ...save,
        lastFreeFallbackDate: todayIsoDate,
        freeFallbackUsedCount: used + 1
      });
      return { granted: true, source: "NO_FILL_FREE_FALLBACK" };
    } finally {
      this.activeAdListenerCount -= 2;
    }
  }

  public async preloadAssetBundle(
    _bundleName: "main-boot" | "theme-act2" | "audio-dialect"
  ): Promise<boolean> {
    return true;
  }

  public log(
    _level: LogLevel,
    _event: string,
    _payload?: Readonly<Record<string, number | string | boolean | null>>
  ): void {}
}
