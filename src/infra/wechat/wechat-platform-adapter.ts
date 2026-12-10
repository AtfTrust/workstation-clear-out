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
import { CozyBgmSequencer } from "../audio/bgm-sequencer";
import { type MinimalAudioContext, synthesizeFoleyCue } from "../audio/foley-synth";
import type {
  IPlatformAdapter,
  LogLevel,
  RectBox,
  RewardedAdResult,
  WindowMetrics,
} from "../interfaces/platform-adapter";

interface WxRewardedVideoAd {
  load(): Promise<void>;
  show(): Promise<void>;
  onClose(cb: (res: { readonly isEnded: boolean }) => void): void;
  offClose(cb: (res: { readonly isEnded: boolean }) => void): void;
  onError(cb: (err: { readonly errMsg: string }) => void): void;
  offError(cb: (err: { readonly errMsg: string }) => void): void;
}

interface WxWindowInfo {
  readonly windowWidth: number;
  readonly windowHeight: number;
  readonly pixelRatio?: number;
  readonly safeArea?: RectBox;
}

interface WxMiniGameGlobal {
  getStorageSync(key: string): string;
  setStorageSync(key: string, value: string): void;
  vibrateShort(opts: { readonly type: "light" | "medium" }): void;
  getMenuButtonBoundingClientRect?(): Partial<RectBox> | null | undefined;
  getWindowInfo?(): WxWindowInfo;
  getSystemInfoSync?(): WxWindowInfo;
  createRewardedVideoAd?(opts: { readonly adUnitId: string }): WxRewardedVideoAd;
  createWebAudioContext?(): MinimalAudioContext;
  shareAppMessage?(opts: { readonly title: string }): void;
  reportEvent?(eventId: string, data?: Record<string, unknown>): void;
}

declare const wx: WxMiniGameGlobal | undefined;

export interface WeChatAdapterConfig {
  readonly rewardedAdUnitId: string;
  readonly isProductionBuild: boolean;
}

const VIBRATE_COOLDOWN_MS = 80;
const AD_TIMEOUT_MS = 8000;

function createFallbackCapsuleRect(winW: number): RectBox {
  return {
    left: winW - 99,
    top: 48,
    width: 87,
    height: 32,
    right: winW - 12,
    bottom: 80,
  };
}

function readWxWindowInfo(): WxWindowInfo | undefined {
  if (typeof wx === "undefined") return undefined;
  try {
    return wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync?.();
  } catch {
    return undefined;
  }
}

function normalizeCapsuleRect(raw: Partial<RectBox> | null | undefined, winW: number): RectBox {
  if (
    !raw ||
    typeof raw.left !== "number" ||
    typeof raw.top !== "number" ||
    typeof raw.width !== "number" ||
    typeof raw.height !== "number" ||
    !Number.isFinite(raw.left) ||
    !Number.isFinite(raw.top) ||
    raw.width <= 0 ||
    raw.height <= 0
  ) {
    return createFallbackCapsuleRect(winW);
  }
  return {
    left: raw.left,
    top: raw.top,
    width: raw.width,
    height: raw.height,
    right: typeof raw.right === "number" ? raw.right : raw.left + raw.width,
    bottom: typeof raw.bottom === "number" ? raw.bottom : raw.top + raw.height,
  };
}

export class WeChatPlatformAdapter implements IPlatformAdapter {
  private readonly config: WeChatAdapterConfig;
  private rewardedAdSingleton: WxRewardedVideoAd | null = null;
  private audioCtx: MinimalAudioContext | null = null;
  private readonly bgm = new CozyBgmSequencer();
  private cachedSave: SaveV4 | null = null;
  private lastVibrateMs = -1000;
  private currentSeq = 0;

  public constructor(config: Readonly<WeChatAdapterConfig>) {
    this.config = config;
  }

  private readRawKey(key: string): string {
    if (typeof wx === "undefined") return "";
    try {
      const val = wx.getStorageSync(key);
      return typeof val === "string" ? val : "";
    } catch {
      return "";
    }
  }

  public loadSave(): SaveV4 {
    if (this.cachedSave) {
      return this.cachedSave;
    }
    const resolved = resolveDualSlotLoad(
      this.readRawKey(SAVE_SLOT_A_KEY),
      this.readRawKey(SAVE_SLOT_B_KEY),
      this.readRawKey(LEGACY_V2_SLOT_A_KEY),
      this.readRawKey(LEGACY_V2_SLOT_B_KEY),
      this.readRawKey(LEGACY_V1_SAVE_KEY),
    );
    this.currentSeq = resolved.seq;
    this.cachedSave = resolved.save;
    return resolved.save;
  }

  public writeSave(save: Readonly<SaveV4>): boolean {
    this.cachedSave = save;
    if (!save.bgmEnabled) {
      this.bgm.silence(this.audioCtx);
    }
    if (typeof wx === "undefined") return false;
    this.currentSeq += 1;
    const targetKey = this.currentSeq % 2 === 1 ? SAVE_SLOT_A_KEY : SAVE_SLOT_B_KEY;
    try {
      wx.setStorageSync(targetKey, wrapSaveEnvelope(save, this.currentSeq));
      return true;
    } catch {
      return false;
    }
  }

  public getMenuButtonRect(): RectBox {
    const info = readWxWindowInfo();
    const winW = Math.max(320, info?.windowWidth ?? 390);
    if (typeof wx === "undefined" || !wx.getMenuButtonBoundingClientRect) {
      return createFallbackCapsuleRect(winW);
    }
    try {
      return normalizeCapsuleRect(wx.getMenuButtonBoundingClientRect(), winW);
    } catch {
      return createFallbackCapsuleRect(winW);
    }
  }

  public getWindowMetrics(): WindowMetrics {
    const info = readWxWindowInfo();
    const winW = Math.max(320, info?.windowWidth ?? 390);
    const winH = Math.max(568, info?.windowHeight ?? 844);
    const dpr = Math.min(3, Math.max(1, info?.pixelRatio ?? 2));
    const safeArea = info?.safeArea ?? {
      left: 0,
      top: 44,
      width: winW,
      height: winH - 68,
      right: winW,
      bottom: winH - 24,
    };
    return {
      windowWidth: winW,
      windowHeight: winH,
      pixelRatio: dpr,
      safeArea,
      capsuleRect: this.getMenuButtonRect(),
      isDesktopWide: winW / winH > 9 / 16 + 0.06,
    };
  }

  public prefersReducedMotion(): boolean {
    return this.loadSave().reducedMotion;
  }

  public vibrateLight(nowMs: number): boolean {
    if (typeof wx === "undefined" || nowMs - this.lastVibrateMs < VIBRATE_COOLDOWN_MS) {
      return false;
    }
    if (!this.loadSave().vibrationEnabled) return false;
    this.lastVibrateMs = nowMs;
    try {
      wx.vibrateShort({ type: "light" });
      return true;
    } catch {
      return false;
    }
  }

  private ensureAudioContext(): MinimalAudioContext | null {
    if (typeof wx === "undefined") return null;
    try {
      if (!this.audioCtx && wx.createWebAudioContext) {
        this.audioCtx = wx.createWebAudioContext();
      }
      return this.audioCtx;
    } catch {
      return null;
    }
  }

  public unlockAudio(): void {
    const ctx = this.ensureAudioContext();
    if (ctx?.state === "suspended" && ctx.resume) {
      try {
        void ctx.resume();
      } catch {
        // Ignore resume error
      }
    }
  }

  public pumpBgm(ducked: boolean, mood: BgmMood = "calm"): void {
    const save = this.loadSave();
    const ctx = save.bgmEnabled ? this.ensureAudioContext() : this.audioCtx;
    this.bgm.pump(ctx, save.bgmEnabled, ducked, mood);
  }

  public playCue(cueId: AudioCueId, comboStep = 0): void {
    if (typeof wx === "undefined" || !this.loadSave().soundEnabled) return;
    try {
      const ctx = this.ensureAudioContext();
      if (ctx) {
        synthesizeFoleyCue(ctx, cueId, comboStep);
      }
    } catch {
      // Ignore audio errors on muted or restricted devices
    }
  }

  public async requestRewardedAd(todayIsoDate: string): Promise<RewardedAdResult> {
    if (typeof wx === "undefined" || !this.config.rewardedAdUnitId || !wx.createRewardedVideoAd) {
      return this.consumeDailyFreeFallback(todayIsoDate);
    }
    if (!this.rewardedAdSingleton) {
      this.rewardedAdSingleton = wx.createRewardedVideoAd({
        adUnitId: this.config.rewardedAdUnitId,
      });
    }
    return this.presentAdWithTimeout(this.rewardedAdSingleton, todayIsoDate);
  }

  private presentAdWithTimeout(
    ad: WxRewardedVideoAd,
    todayIsoDate: string,
  ): Promise<RewardedAdResult> {
    return new Promise<RewardedAdResult>((resolve) => {
      let settled = false;
      const timer = setTimeout(() => {
        finish(this.consumeDailyFreeFallback(todayIsoDate));
      }, AD_TIMEOUT_MS);

      const finish = (res: RewardedAdResult): void => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        ad.offClose(handleClose);
        ad.offError(handleError);
        resolve(res);
      };
      const handleClose = (res: { readonly isEnded: boolean }): void => {
        finish(
          res?.isEnded
            ? { granted: true, source: "COMPLETED" }
            : { granted: false, reason: "USER_CLOSED_EARLY" },
        );
      };
      const handleError = (): void => {
        finish(this.consumeDailyFreeFallback(todayIsoDate));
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

  private consumeDailyFreeFallback(todayIsoDate: string): RewardedAdResult {
    const save = this.loadSave();
    const usedToday = save.lastFreeFallbackDate === todayIsoDate ? save.freeFallbackUsedCount : 0;
    if (usedToday >= 1) {
      return { granted: false, reason: "QUOTA_EXHAUSTED" };
    }
    this.writeSave({
      ...save,
      lastFreeFallbackDate: todayIsoDate,
      freeFallbackUsedCount: usedToday + 1,
    });
    return { granted: true, source: "NO_FILL_FREE_FALLBACK" };
  }

  public shareProgress(title: string): void {
    if (typeof wx !== "undefined" && wx.shareAppMessage) {
      wx.shareAppMessage({ title });
    }
  }

  public reportEvent(
    eventName: string,
    payload?: Readonly<Record<string, number | string | boolean | null>>,
  ): void {
    if (typeof wx !== "undefined" && wx.reportEvent) {
      try {
        wx.reportEvent(eventName, payload ? { ...payload } : {});
      } catch {
        // Ignore telemetry errors
      }
    }
  }

  public log(
    level: LogLevel,
    event: string,
    payload?: Readonly<Record<string, number | string | boolean | null>>,
  ): void {
    if (this.config.isProductionBuild && level === "debug") return;
    this.reportEvent(`log_${level}_${event}`, payload);
  }
}
