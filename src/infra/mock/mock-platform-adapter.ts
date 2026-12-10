import type { AudioCueId, BgmMood, SaveV4 } from "../../configs/types";
import {
  LEGACY_V1_SAVE_KEY,
  LEGACY_V2_SLOT_A_KEY,
  LEGACY_V2_SLOT_B_KEY,
  SAVE_SLOT_A_KEY,
  SAVE_SLOT_B_KEY,
  resolveDualSlotLoad,
  wrapSaveEnvelope,
} from "../../core/save";
import type {
  IPlatformAdapter,
  LogLevel,
  RectBox,
  RewardedAdResult,
  WindowMetrics,
} from "../interfaces/platform-adapter";

export interface MockAdapterOptions {
  readonly simulateAdMode?: "COMPLETE" | "NO_FILL" | "EARLY_CLOSE";
  readonly isDesktopWide?: boolean;
  readonly windowWidth?: number;
  readonly windowHeight?: number;
  readonly pixelRatio?: number;
  readonly menuButtonRect?: RectBox;
  readonly initialStorage?: Readonly<Record<string, string>>;
}

const VIBRATE_COOLDOWN_MS = 80;

export class MockPlatformAdapter implements IPlatformAdapter {
  private readonly storage = new Map<string, string>();
  private adMode: "COMPLETE" | "NO_FILL" | "EARLY_CLOSE";
  private readonly isDesktopWideFlag: boolean;
  private windowWidth: number;
  private windowHeight: number;
  private pixelRatio: number;
  private customMenuButtonRect: RectBox | null;
  private lastVibrateMs = -1000;
  private vibrateTriggeredCount = 0;
  private activeAdListenerCount = 0;
  private adCreateCallCount = 0;
  private adSingletonCreated = false;
  private currentSeq = 0;
  private audioUnlocked = false;
  private bgmActive = false;
  private currentBgmMood: BgmMood = "shop";
  private readonly playedCues: AudioCueId[] = [];
  private readonly reportedEvents: string[] = [];

  public constructor(options?: Readonly<MockAdapterOptions>) {
    this.adMode = options?.simulateAdMode ?? "COMPLETE";
    this.isDesktopWideFlag = options?.isDesktopWide ?? false;
    this.windowWidth = options?.windowWidth ?? (this.isDesktopWideFlag ? 1280 : 390);
    this.windowHeight = options?.windowHeight ?? (this.isDesktopWideFlag ? 800 : 844);
    this.pixelRatio = options?.pixelRatio ?? 2;
    this.customMenuButtonRect = options?.menuButtonRect ?? null;
    if (options?.initialStorage) {
      for (const [k, v] of Object.entries(options.initialStorage)) {
        this.storage.set(k, v);
      }
    }
  }

  public setAdMode(mode: "COMPLETE" | "NO_FILL" | "EARLY_CLOSE"): void {
    this.adMode = mode;
  }

  public setMenuButtonRect(rect: Readonly<RectBox>): void {
    this.customMenuButtonRect = { ...rect };
  }

  public setViewportSize(width: number, height: number, pixelRatio = this.pixelRatio): void {
    this.windowWidth = width;
    this.windowHeight = height;
    this.pixelRatio = pixelRatio;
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

  public getReportedEvents(): readonly string[] {
    return [...this.reportedEvents];
  }

  public isBgmRunning(): boolean {
    return this.bgmActive;
  }

  public getCurrentBgmMood(): BgmMood {
    return this.currentBgmMood;
  }

  public loadSave(): SaveV4 {
    const resolved = resolveDualSlotLoad(
      this.readRawKey(SAVE_SLOT_A_KEY),
      this.readRawKey(SAVE_SLOT_B_KEY),
      this.readRawKey(LEGACY_V2_SLOT_A_KEY),
      this.readRawKey(LEGACY_V2_SLOT_B_KEY),
      this.readRawKey(LEGACY_V1_SAVE_KEY),
    );
    this.currentSeq = resolved.seq;
    return resolved.save;
  }

  public writeSave(save: Readonly<SaveV4>): boolean {
    if (!save.bgmEnabled) {
      this.bgmActive = false;
    }
    this.currentSeq += 1;
    const key = this.currentSeq % 2 === 1 ? SAVE_SLOT_A_KEY : SAVE_SLOT_B_KEY;
    this.storage.set(key, wrapSaveEnvelope(save, this.currentSeq));
    return true;
  }

  public getMenuButtonRect(): RectBox {
    if (this.customMenuButtonRect) {
      return this.customMenuButtonRect;
    }
    const isWide = this.isDesktopWideFlag || this.windowWidth / this.windowHeight > 9 / 16 + 0.06;
    if (isWide) {
      return {
        left: this.windowWidth - 100,
        top: 12,
        width: 87,
        height: 32,
        right: this.windowWidth - 13,
        bottom: 44,
      };
    }
    return {
      left: this.windowWidth - 99,
      top: 48,
      width: 87,
      height: 32,
      right: this.windowWidth - 12,
      bottom: 80,
    };
  }

  public getWindowMetrics(): WindowMetrics {
    const isWide = this.isDesktopWideFlag || this.windowWidth / this.windowHeight > 9 / 16 + 0.06;
    const safeArea = isWide
      ? {
          left: 0,
          top: 0,
          width: this.windowWidth,
          height: this.windowHeight,
          right: this.windowWidth,
          bottom: this.windowHeight,
        }
      : {
          left: 0,
          top: 47,
          width: this.windowWidth,
          height: this.windowHeight - 81,
          right: this.windowWidth,
          bottom: this.windowHeight - 34,
        };
    return {
      windowWidth: this.windowWidth,
      windowHeight: this.windowHeight,
      pixelRatio: this.pixelRatio,
      safeArea,
      capsuleRect: this.getMenuButtonRect(),
      isDesktopWide: isWide,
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
