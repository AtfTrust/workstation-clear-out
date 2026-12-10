import cozyAtlasJson from "../../assets/configs/cozy-atlas.json";
import facilitiesJson from "../../assets/configs/facilities.json";
import fontMetricsJson from "../../assets/configs/font-metrics.json";
import copyJson from "../../assets/copy/zh-CN.json";
import ch1LevelsJson from "../../assets/levels/ch1.json";
import ch2LevelsJson from "../../assets/levels/ch2.json";
import ch3LevelsJson from "../../assets/levels/ch3.json";
import ch4LevelsJson from "../../assets/levels/ch4.json";
import ch5LevelsJson from "../../assets/levels/ch5.json";
import type {
  AsciiLevelConfig,
  CopyCatalog,
  CozyAtlasManifest,
  FacilitiesCatalog,
  FontMetricsTable,
} from "../configs/types";
import { WebPlatformAdapter } from "../infra/web/web-platform-adapter";
import { type ImageLike, loadArtRegistry } from "../render/assets";
import { clearStrokeTextCache } from "../render/stroke-text-cache";
import { setRuntimeFontFamily } from "../render/typography";
import { GameApp } from "./game-app";

interface PreventableEventLike {
  preventDefault?(): void;
}

interface FontFaceInstanceLike {
  load(): Promise<FontFaceInstanceLike>;
}

interface FontSetLike {
  add?(face: FontFaceInstanceLike): void;
  load?(fontSpec: string, sampleText?: string): Promise<unknown>;
}

interface SelectionLike {
  removeAllRanges?(): void;
}

interface DomGlobalLike {
  readonly location?: { readonly search?: string };
  readonly document?: {
    getElementById(id: string): HTMLElement | null;
    readonly hidden?: boolean;
    readonly fonts?: FontSetLike;
    addEventListener(type: string, cb: (ev: PreventableEventLike) => void, opts?: unknown): void;
  };
  readonly Image?: new () => ImageLike;
  readonly FontFace?: new (family: string, source: string) => FontFaceInstanceLike;
  readonly __WCO_INLINE_FONT_URI__?: string;
  getSelection?(): SelectionLike | null;
  addEventListener?(type: string, cb: () => void, opts?: unknown): void;
  requestAnimationFrame?(cb: () => void): number;
  __WCO_APP__?: GameApp;
}

function attachGlobalAudioUnlock(g: DomGlobalLike, platform: WebPlatformAdapter): void {
  const unlock = (): void => {
    platform.unlockAudio();
  };
  for (const evt of ["pointerdown", "pointerup", "touchend", "click", "keydown"]) {
    g.document?.addEventListener(evt, unlock, { capture: true, passive: true });
  }
}

function notifyBundledFontReady(): void {
  setRuntimeFontFamily("WcoRounded");
  clearStrokeTextCache();
}

function preloadBundledGameFont(g: DomGlobalLike): void {
  const fonts = g.document?.fonts;
  if (!fonts) return;
  const fontUrl = g.__WCO_INLINE_FONT_URI__ ?? "./fonts/wco-rounded.ttf";

  if (g.FontFace && fonts.add) {
    try {
      const face = new g.FontFace("WcoRounded", `url(${fontUrl})`);
      void face
        .load()
        .then((loaded) => {
          fonts.add?.(loaded);
          notifyBundledFontReady();
        })
        .catch(() => {});
      return;
    } catch {
      // Fallback to document.fonts.load
    }
  }
  void fonts
    .load?.('400 24px "WcoRounded"', "云朵鸭鸭茶铺消消乐新品解锁升级装修上架撤回洗牌移出")
    ?.then(() => {
      notifyBundledFontReady();
    })
    .catch(() => {});
}

function installLongPressSelectionGuards(
  g: DomGlobalLike,
  canvas: HTMLCanvasElement,
  platform: WebPlatformAdapter,
): void {
  const clearSelection = (): void => {
    g.getSelection?.()?.removeAllRanges?.();
  };
  const blockDefault = (ev: PreventableEventLike): void => {
    ev.preventDefault?.();
    clearSelection();
  };

  for (const evt of ["contextmenu", "selectstart", "dragstart", "copy"]) {
    g.document?.addEventListener(evt, blockDefault, { capture: true, passive: false });
  }
  g.document?.addEventListener("selectionchange", clearSelection, { passive: true });

  canvas.addEventListener(
    "touchstart",
    (e: TouchEvent) => {
      platform.unlockAudio();
      clearSelection();
      e.preventDefault();
    },
    { passive: false },
  );
  canvas.addEventListener(
    "touchmove",
    (e: TouchEvent) => {
      e.preventDefault();
    },
    { passive: false },
  );
}

function bindCanvasPointerEvents(
  g: DomGlobalLike,
  canvas: HTMLCanvasElement,
  platform: WebPlatformAdapter,
  app: GameApp,
): void {
  canvas.addEventListener("pointerdown", (e: PointerEvent) => {
    platform.unlockAudio();
    g.getSelection?.()?.removeAllRanges?.();
    const rect = canvas.getBoundingClientRect();
    app.handlePointerDown(e.clientX - rect.left, e.clientY - rect.top, Date.now());
  });
  canvas.addEventListener("pointermove", (e: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    app.handlePointerMove(e.clientX - rect.left, e.clientY - rect.top);
  });
  canvas.addEventListener("pointerup", (e: PointerEvent) => {
    platform.unlockAudio();
    const rect = canvas.getBoundingClientRect();
    app.handlePointerUp(e.clientX - rect.left, e.clientY - rect.top, Date.now());
  });
  canvas.addEventListener("pointercancel", () => {
    app.handlePointerCancel();
  });
  canvas.addEventListener(
    "wheel",
    (e: WheelEvent) => {
      e.preventDefault();
      app.handleWheel(e.deltaY);
    },
    { passive: false },
  );
}

function hasSafeCapsuleQuery(g: DomGlobalLike): boolean {
  const search = g.location?.search ?? "";
  return /(?:^|[?&])safe=on(?:&|$)/.test(search);
}

function bootWebPreview(): void {
  const g = globalThis as unknown as DomGlobalLike;
  if (!g.document || !g.Image) return;

  const canvas = g.document.getElementById("game-canvas") as HTMLCanvasElement | null;
  const stageShell = g.document.getElementById("stage-shell");
  if (!canvas) return;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const platform = new WebPlatformAdapter();
  attachGlobalAudioUnlock(g, platform);
  preloadBundledGameFont(g);
  installLongPressSelectionGuards(g, canvas, platform);

  const manifest = cozyAtlasJson as unknown as CozyAtlasManifest;
  const fontMetrics = fontMetricsJson as unknown as FontMetricsTable;
  const catalog = facilitiesJson as unknown as FacilitiesCatalog;
  const copy = copyJson as unknown as CopyCatalog;
  const ImageCtor = g.Image;
  const art = loadArtRegistry(() => new ImageCtor(), manifest, "./images");
  const levels = [
    ...(ch1LevelsJson as unknown as AsciiLevelConfig[]),
    ...(ch2LevelsJson as unknown as AsciiLevelConfig[]),
    ...(ch3LevelsJson as unknown as AsciiLevelConfig[]),
    ...(ch4LevelsJson as unknown as AsciiLevelConfig[]),
    ...(ch5LevelsJson as unknown as AsciiLevelConfig[]),
  ];

  const app = new GameApp({
    platform,
    art,
    levels,
    catalog,
    copy,
    fontMetrics,
    manifest,
    renderMockCapsule: hasSafeCapsuleQuery(g),
  });
  g.__WCO_APP__ = app;

  const syncViewport = (): void => {
    app.refreshLayout();
    const l = app.getLayout();
    canvas.width = Math.floor(l.winW * l.dpr);
    canvas.height = Math.floor(l.winH * l.dpr);
    canvas.style.width = `${l.winW}px`;
    canvas.style.height = `${l.winH}px`;
  };
  syncViewport();
  g.addEventListener?.("resize", syncViewport);
  bindCanvasPointerEvents(g, canvas, platform, app);

  let backgroundPaused = false;
  g.document.addEventListener("visibilitychange", () => {
    backgroundPaused = g.document?.hidden === true;
    if (!backgroundPaused) {
      platform.unlockAudio();
    }
  });

  stageShell?.addEventListener("contentvisibilityautostatechange", (ev: Event) => {
    const skipped = (ev as unknown as { readonly skipped?: boolean }).skipped;
    backgroundPaused = skipped === true;
  });

  const raf =
    g.requestAnimationFrame?.bind(g) ??
    ((cb: () => void) => setTimeout(cb, 16) as unknown as number);

  const frame = (): void => {
    if (!backgroundPaused) {
      const now = Date.now();
      app.tick(now);
      const l = app.getLayout();
      ctx.save();
      ctx.setTransform(l.dpr, 0, 0, l.dpr, 0, 0);
      app.render(ctx, now);
      ctx.restore();
    }
    raf(frame);
  };
  raf(frame);
}

bootWebPreview();
