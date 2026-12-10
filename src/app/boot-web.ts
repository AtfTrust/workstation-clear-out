import trinketsJson from "../../assets/configs/trinkets.json";
import copyJson from "../../assets/copy/zh-CN.json";
import ch1LevelsJson from "../../assets/levels/ch1.json";
import ch2LevelsJson from "../../assets/levels/ch2.json";
import ch3LevelsJson from "../../assets/levels/ch3.json";
import ch4LevelsJson from "../../assets/levels/ch4.json";
import ch5LevelsJson from "../../assets/levels/ch5.json";
import type { AsciiLevelConfig, CopyCatalog, TrinketConfig } from "../configs/types";
import { WebPlatformAdapter } from "../infra/web/web-platform-adapter";
import { type ImageLike, loadArtRegistry } from "../render/assets";
import { GameApp } from "./game-app";

interface PreventableEventLike {
  preventDefault?(): void;
}

interface FontSetLike {
  load?(fontSpec: string, sampleText?: string): Promise<unknown>;
}

interface SelectionLike {
  removeAllRanges?(): void;
}

interface DomGlobalLike {
  readonly document?: {
    getElementById(id: string): HTMLElement | null;
    readonly hidden?: boolean;
    readonly fonts?: FontSetLike;
    addEventListener(type: string, cb: (ev: PreventableEventLike) => void, opts?: unknown): void;
  };
  readonly Image?: new () => ImageLike;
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

function preloadGameWebFonts(g: DomGlobalLike): void {
  const fonts = g.document?.fonts;
  if (!fonts?.load) return;
  void fonts.load('900 26px "ZCOOL KuaiLe"', "工位清个空开始闯关选关每日挑战游戏设置继续连击三消");
  void fonts.load('800 18px "M PLUS Rounded 1c"', "第1234567890关已通摆件撤回洗牌提示重来回桌面");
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
  preloadGameWebFonts(g);
  installLongPressSelectionGuards(g, canvas, platform);

  const ImageCtor = g.Image;
  const art = loadArtRegistry(() => new ImageCtor(), "./images");
  const levels = [
    ...(ch1LevelsJson as unknown as AsciiLevelConfig[]),
    ...(ch2LevelsJson as unknown as AsciiLevelConfig[]),
    ...(ch3LevelsJson as unknown as AsciiLevelConfig[]),
    ...(ch4LevelsJson as unknown as AsciiLevelConfig[]),
    ...(ch5LevelsJson as unknown as AsciiLevelConfig[]),
  ];
  const trinkets = trinketsJson as unknown as TrinketConfig[];
  const copy = copyJson as unknown as CopyCatalog;

  const app = new GameApp({ platform, art, levels, trinkets, copy });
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
