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

interface AudioSessionLike {
  type: string;
}

interface HtmlAudioElementLike {
  volume: number;
  play(): Promise<void> | void;
}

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
    readonly audioSession?: AudioSessionLike;
  };
  readonly AudioContext?: new () => MinimalAudioContext;
  readonly webkitAudioContext?: new () => MinimalAudioContext;
  readonly Audio?: new (src?: string) => HtmlAudioElementLike;
  matchMedia?(query: string): { readonly matches: boolean };
}

const SILENT_WAV_DATA_URI =
  "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA";

function getBrowserGlobal(): BrowserGlobalLike {
  return globalThis as unknown as BrowserGlobalLike;
}

function primeSilentWebKitBuffer(ctx: MinimalAudioContext): void {
  try {
    if (!ctx.createBuffer || !ctx.createBufferSource) return;
    const buf = ctx.createBuffer(1, 1, 22050);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.connect(ctx.destination);
    src.start(0);
  } catch {
    // Ignore buffer prime failure
  }
}

export class WebPlatformAdapter implements IPlatformAdapter {
  private audioCtx: MinimalAudioContext | null = null;
  private audioUnlocked = false;
  private htmlAudioPrimed = false;
  private lastDucked = false;
  private lastMood: BgmMood = "shop";
  private readonly bgm = new CozyBgmSequencer();
  private cachedSave: SaveV4 | null = null;
  private lastVibrateMs = -1000;
  private currentSeq = 0;

  private readRawKey(key: string): string {
    try {
      return getBrowserGlobal().localStorage?.getItem(key) ?? "";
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
    this.currentSeq += 1;
    const key = this.currentSeq % 2 === 1 ? SAVE_SLOT_A_KEY : SAVE_SLOT_B_KEY;
    try {
      getBrowserGlobal().localStorage?.setItem(key, wrapSaveEnvelope(save, this.currentSeq));
      return true;
    } catch {
      return false;
    }
  }

  public getMenuButtonRect(): RectBox {
    const g = getBrowserGlobal();
    const winW = Math.max(320, g.innerWidth ?? 390);
    const winH = Math.max(568, g.innerHeight ?? 844);
    const isWide = winW / winH > 9 / 16 + 0.06;
    const top = isWide ? 16 : 48;
    return {
      left: winW - 99,
      top,
      width: 87,
      height: 32,
      right: winW - 12,
      bottom: top + 32,
    };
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
      capsuleRect: this.getMenuButtonRect(),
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
      if (g.navigator?.audioSession) {
        g.navigator.audioSession.type = "playback";
      }
      const Ctor = g.AudioContext ?? g.webkitAudioContext;
      if (!this.audioCtx && Ctor) {
        this.audioCtx = new Ctor();
      }
      return this.audioCtx;
    } catch {
      return null;
    }
  }

  private primeHtmlAudioChannel(): void {
    if (this.htmlAudioPrimed) return;
    this.htmlAudioPrimed = true;
    try {
      const AudioCtor = getBrowserGlobal().Audio;
      if (!AudioCtor) return;
      const clip = new AudioCtor(SILENT_WAV_DATA_URI);
      clip.volume = 0.01;
      const p = clip.play();
      if (p && typeof p.catch === "function") {
        p.catch(() => {
          this.htmlAudioPrimed = false;
        });
      }
    } catch {
      this.htmlAudioPrimed = false;
    }
  }

  public unlockAudio(): void {
    this.audioUnlocked = true;
    this.primeHtmlAudioChannel();
    const ctx = this.ensureAudioContext();
    if (!ctx) return;

    primeSilentWebKitBuffer(ctx);
    if (ctx.state !== "running" && ctx.resume) {
      try {
        const res = ctx.resume();
        if (res && typeof res.then === "function") {
          res
            .then(() => {
              this.pumpBgm(this.lastDucked, this.lastMood);
            })
            .catch(() => {});
        }
      } catch {
        // Ignore gesture unlock error
      }
    }
    this.pumpBgm(this.lastDucked, this.lastMood);
  }

  public pumpBgm(ducked: boolean, mood: BgmMood = "calm"): void {
    this.lastDucked = ducked;
    this.lastMood = mood;
    if (!this.audioUnlocked) return;
    const save = this.loadSave();
    const ctx = save.bgmEnabled ? this.ensureAudioContext() : this.audioCtx;
    this.bgm.pump(ctx, save.bgmEnabled, ducked, mood);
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
