import type { AudioCueId, SaveV2 } from "../../configs/types";
import {
  LEGACY_V1_SAVE_KEY,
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
  RewardedAdResult,
  WindowMetrics,
} from "../interfaces/platform-adapter";

interface BrowserGlobalLike {
  readonly innerWidth?: number;
  readonly innerHeight?: number;
  readonly devicePixelRatio?: number;
  readonly localStorage?: {
    getItem(key: string): string | null;
    setItem(key: string, value: string): void;
  };
  readonly navigator?: {
    vibrate?(ms: number): boolean;
    clipboard?: { writeText(text: string): Promise<void> };
  };
  readonly AudioContext?: new () => MinimalAudioContext;
  readonly webkitAudioContext?: new () => MinimalAudioContext;
  matchMedia?(query: string): { readonly matches: boolean };
}

function getBrowserGlobal(): BrowserGlobalLike {
  return globalThis as unknown as BrowserGlobalLike;
}

export class WebPlatformAdapter implements IPlatformAdapter {
  private audioCtx: MinimalAudioContext | null = null;
  private audioUnlocked = false;
  private readonly bgm = new CozyBgmSequencer();
  private cachedSave: SaveV2 | null = null;
  private lastVibrateMs = -1000;
  private currentSeq = 0;

  private readRawKey(key: string): string {
    try {
      return getBrowserGlobal().localStorage?.getItem(key) ?? "";
    } catch {
      return "";
    }
  }

  public loadSave(): SaveV2 {
    if (this.cachedSave) {
      return this.cachedSave;
    }
    const resolved = resolveDualSlotLoad(
      this.readRawKey(SAVE_SLOT_A_KEY),
      this.readRawKey(SAVE_SLOT_B_KEY),
      this.readRawKey(LEGACY_V1_SAVE_KEY),
    );
    this.currentSeq = resolved.seq;
    this.cachedSave = resolved.save;
    return resolved.save;
  }

  public writeSave(save: Readonly<SaveV2>): boolean {
    this.cachedSave = save;
    if (!save.bgmEnabled) {
      this.bgm.silence(this.audioCtx);
    }
    this.currentSeq += 1;
    const key = this.currentSeq % 2 === 1 ? SAVE_SLOT_A_KEY : SAVE_SLOT_B_KEY;
    try {
      getBrowserGlobal().localStorage?.setItem(key, wrapSaveEnvelope(save, this.currentSeq));
      return true;
    } catch {
      return false;
    }
  }

  public getWindowMetrics(): WindowMetrics {
    const g = getBrowserGlobal();
    const winW = Math.max(320, g.innerWidth ?? 390);
    const winH = Math.max(568, g.innerHeight ?? 844);
    const dpr = Math.min(3, Math.max(1, g.devicePixelRatio ?? 2));
    const isWide = winW / winH > 9 / 16 + 0.06;

    return {
      windowWidth: winW,
      windowHeight: winH,
      pixelRatio: dpr,
      safeArea: {
        left: 0,
        top: isWide ? 16 : 24,
        width: winW,
        height: winH - 36,
        right: winW,
        bottom: winH - 12,
      },
      capsuleRect: {
        left: winW - 97,
        top: isWide ? 16 : 24,
        width: 87,
        height: 32,
        right: winW - 10,
        bottom: isWide ? 48 : 56,
      },
      isDesktopWide: isWide,
    };
  }

  public prefersReducedMotion(): boolean {
    const osReduced =
      getBrowserGlobal().matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    return osReduced || this.loadSave().reducedMotion;
  }

  public vibrateLight(nowMs: number): boolean {
    if (nowMs - this.lastVibrateMs < 80 || !this.loadSave().vibrationEnabled) {
      return false;
    }
    this.lastVibrateMs = nowMs;
    try {
      getBrowserGlobal().navigator?.vibrate?.(10);
      return true;
    } catch {
      return false;
    }
  }

  private ensureAudioContext(): MinimalAudioContext | null {
    try {
      const g = getBrowserGlobal();
      const Ctor = g.AudioContext ?? g.webkitAudioContext;
      if (!this.audioCtx && Ctor) {
        this.audioCtx = new Ctor();
      }
      return this.audioCtx;
    } catch {
      return null;
    }
  }

  public unlockAudio(): void {
    this.audioUnlocked = true;
    const ctx = this.ensureAudioContext();
    if (ctx?.state === "suspended" && ctx.resume) {
      try {
        void ctx.resume();
      } catch {
        // Ignore gesture unlock error
      }
    }
  }

  public pumpBgm(ducked: boolean): void {
    if (!this.audioUnlocked) return;
    const save = this.loadSave();
    const ctx = save.bgmEnabled ? this.ensureAudioContext() : this.audioCtx;
    this.bgm.pump(ctx, save.bgmEnabled, ducked);
  }

  public playCue(cueId: AudioCueId, comboStep = 0): void {
    if (!this.loadSave().soundEnabled) return;
    try {
      const ctx = this.ensureAudioContext();
      if (ctx) {
        synthesizeFoleyCue(ctx, cueId, comboStep);
      }
    } catch {
      // Ignore autoplay restrictions before user gesture
    }
  }

  public async requestRewardedAd(_todayIsoDate: string): Promise<RewardedAdResult> {
    return { granted: true, source: "COMPLETED" };
  }

  public shareProgress(title: string): void {
    void getBrowserGlobal().navigator?.clipboard?.writeText(title);
  }

  public reportEvent(
    _eventName: string,
    _payload?: Readonly<Record<string, number | string | boolean | null>>,
  ): void {}

  public log(
    _level: LogLevel,
    _event: string,
    _payload?: Readonly<Record<string, number | string | boolean | null>>,
  ): void {}
}
