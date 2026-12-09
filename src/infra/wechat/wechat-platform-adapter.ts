import type { AudioCueConfig, PlayerSaveData } from "../../configs/types";
import {
  CURRENT_SAVE_SCHEMA_VERSION,
  type IPlatformAdapter,
  type LogLevel,
  type RewardedAdResult,
  type WindowMetrics,
  createDefaultSaveData
} from "../interfaces/platform-adapter";

interface WxRewardedVideoAd {
  load(): Promise<void>;
  show(): Promise<void>;
  onClose(cb: (res: { readonly isEnded: boolean }) => void): void;
  offClose(cb: (res: { readonly isEnded: boolean }) => void): void;
  onError(cb: (err: { readonly errMsg: string }) => void): void;
  offError(cb: (err: { readonly errMsg: string }) => void): void;
}

interface WxMiniGameGlobal {
  getStorageSync(key: string): string;
  setStorageSync(key: string, value: string): void;
  vibrateShort(opts: { readonly type: "light" | "medium" }): void;
  getMenuButtonBoundingClientRect(): {
    readonly left: number;
    readonly top: number;
    readonly width: number;
    readonly height: number;
    readonly right: number;
    readonly bottom: number;
  };
  getWindowInfo(): {
    readonly windowWidth: number;
    readonly windowHeight: number;
    readonly safeArea: {
      readonly left: number;
      readonly top: number;
      readonly width: number;
      readonly height: number;
      readonly right: number;
      readonly bottom: number;
    };
  };
  createRewardedVideoAd(opts: { readonly adUnitId: string }): WxRewardedVideoAd;
}

declare const wx: WxMiniGameGlobal | undefined;

export interface WeChatAdapterConfig {
  readonly rewardedAdUnitId: string;
  readonly isProductionBuild: boolean;
}

const STORAGE_KEY = "wco_save_v1";
const VIBRATE_COOLDOWN_MS = 80;

function sanitizeSavePayload(raw: string): PlayerSaveData {
  const fallback = createDefaultSaveData();
  if (!raw) {
    return fallback;
  }
  try {
    const parsed = JSON.parse(raw) as Partial<PlayerSaveData>;
    const rescuedLevel =
      typeof parsed.highestUnlockedLevel === "number" && parsed.highestUnlockedLevel >= 1
        ? Math.trunc(parsed.highestUnlockedLevel)
        : 1;
    if (parsed.schemaVersion !== CURRENT_SAVE_SCHEMA_VERSION || !parsed.clearedTripletsByItem) {
      return { ...fallback, highestUnlockedLevel: rescuedLevel };
    }
    return {
      schemaVersion: CURRENT_SAVE_SCHEMA_VERSION,
      highestUnlockedLevel: rescuedLevel,
      clearedTripletsByItem: { ...fallback.clearedTripletsByItem, ...parsed.clearedTripletsByItem },
      lastFreeFallbackDate:
        typeof parsed.lastFreeFallbackDate === "string" ? parsed.lastFreeFallbackDate : "",
      freeFallbackUsedCount:
        typeof parsed.freeFallbackUsedCount === "number" ? parsed.freeFallbackUsedCount : 0,
      cumulativeActiveMs:
        typeof parsed.cumulativeActiveMs === "number" ? parsed.cumulativeActiveMs : 0,
      soundEnabled: typeof parsed.soundEnabled === "boolean" ? parsed.soundEnabled : true,
      vibrationEnabled: typeof parsed.vibrationEnabled === "boolean" ? parsed.vibrationEnabled : true
    };
  } catch {
    return fallback;
  }
}

export class WeChatPlatformAdapter implements IPlatformAdapter {
  private readonly config: WeChatAdapterConfig;
  private rewardedAdSingleton: WxRewardedVideoAd | null = null;
  private lastVibrateMs = -1000;
  private readonly loadedBundles = new Set<string>(["main-boot"]);

  public constructor(config: Readonly<WeChatAdapterConfig>) {
    this.config = config;
  }

  public loadPlayerSave(): PlayerSaveData {
    if (typeof wx === "undefined") {
      return createDefaultSaveData();
    }
    try {
      return sanitizeSavePayload(wx.getStorageSync(STORAGE_KEY));
    } catch {
      return createDefaultSaveData();
    }
  }

  public savePlayerSave(data: Readonly<PlayerSaveData>): boolean {
    if (typeof wx === "undefined") {
      return false;
    }
    try {
      wx.setStorageSync(STORAGE_KEY, JSON.stringify(data));
      return true;
    } catch {
      return false;
    }
  }

  public getWindowMetrics(): WindowMetrics {
    if (typeof wx === "undefined") {
      return {
        windowWidth: 375,
        windowHeight: 812,
        safeArea: { left: 0, top: 44, width: 375, height: 734, right: 375, bottom: 778 },
        capsuleRect: { left: 278, top: 48, width: 87, height: 32, right: 365, bottom: 80 },
        isDesktopWide: false
      };
    }
    const win = wx.getWindowInfo();
    const capsule = wx.getMenuButtonBoundingClientRect();
    const aspect = win.windowWidth / Math.max(1, win.windowHeight);
    return {
      windowWidth: win.windowWidth,
      windowHeight: win.windowHeight,
      safeArea: win.safeArea,
      capsuleRect: capsule,
      isDesktopWide: aspect > 9 / 16 + 0.04
    };
  }

  public vibrateTap(nowMs: number): boolean {
    if (typeof wx === "undefined" || nowMs - this.lastVibrateMs < VIBRATE_COOLDOWN_MS) {
      return false;
    }
    this.lastVibrateMs = nowMs;
    wx.vibrateShort({ type: "light" });
    return true;
  }

  public playAudioCue(_cueId: AudioCueConfig["cueId"], _pitchScale = 1): void {}

  public async requestRewardedAd(todayIsoDate: string): Promise<RewardedAdResult> {
    if (typeof wx === "undefined" || !this.config.rewardedAdUnitId) {
      return this.consumeDailyFreeFallback(todayIsoDate);
    }
    if (!this.rewardedAdSingleton) {
      this.rewardedAdSingleton = wx.createRewardedVideoAd({
        adUnitId: this.config.rewardedAdUnitId
      });
    }
    const ad = this.rewardedAdSingleton;
    return new Promise<RewardedAdResult>((resolve) => {
      const handleClose = (res: { readonly isEnded: boolean }): void => {
        cleanup();
        resolve(
          res.isEnded
            ? { granted: true, source: "COMPLETED" }
            : { granted: false, reason: "USER_CLOSED_EARLY" }
        );
      };
      const handleError = (): void => {
        cleanup();
        resolve(this.consumeDailyFreeFallback(todayIsoDate));
      };
      const cleanup = (): void => {
        ad.offClose(handleClose);
        ad.offError(handleError);
      };
      ad.onClose(handleClose);
      ad.onError(handleError);
      ad.show().catch(() => {
        ad.load()
          .then(() => ad.show())
          .catch(() => handleError());
      });
    });
  }

  public async preloadAssetBundle(
    bundleName: "main-boot" | "theme-act2" | "audio-dialect"
  ): Promise<boolean> {
    this.loadedBundles.add(bundleName);
    return true;
  }

  public log(
    level: LogLevel,
    event: string,
    payload?: Readonly<Record<string, number | string | boolean | null>>
  ): void {
    if (this.config.isProductionBuild && level === "debug") {
      return;
    }
    if (level === "error" || level === "warn") {
      console.warn(`[WCO:${level}] ${event}`, payload ?? {});
    }
  }

  private consumeDailyFreeFallback(todayIsoDate: string): RewardedAdResult {
    const save = this.loadPlayerSave();
    const usedToday = save.lastFreeFallbackDate === todayIsoDate ? save.freeFallbackUsedCount : 0;
    if (usedToday >= 1) {
      return { granted: false, reason: "QUOTA_EXHAUSTED" };
    }
    this.savePlayerSave({
      ...save,
      lastFreeFallbackDate: todayIsoDate,
      freeFallbackUsedCount: usedToday + 1
    });
    return { granted: true, source: "NO_FILL_FREE_FALLBACK" };
  }
}
