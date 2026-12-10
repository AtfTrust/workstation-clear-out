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
import { WeChatPlatformAdapter } from "../infra/wechat/wechat-platform-adapter";
import { type ImageLike, loadArtRegistry } from "../render/assets";
import { type OffscreenCanvasLike, setStrokeTextCanvasFactory } from "../render/stroke-text-cache";
import { setRuntimeFontFamily } from "../render/typography";
import { GameApp } from "./game-app";

interface WxTouchPoint {
  readonly clientX?: number;
  readonly clientY?: number;
  readonly pageX?: number;
  readonly pageY?: number;
}

interface WxRuntime {
  createCanvas(): HTMLCanvasElement;
  createImage(): ImageLike;
  loadFont?(path: string): string | null;
  onTouchStart(cb: (e: { readonly touches: readonly WxTouchPoint[] }) => void): void;
  onTouchMove(cb: (e: { readonly touches: readonly WxTouchPoint[] }) => void): void;
  onTouchEnd(cb: (e: { readonly changedTouches: readonly WxTouchPoint[] }) => void): void;
  onTouchCancel?(cb: () => void): void;
  onWindowResize?(cb: () => void): void;
  onHide?(cb: () => void): void;
  onShow?(cb: () => void): void;
  onShareAppMessage?(cb: () => { readonly title: string }): void;
}

declare const wx: WxRuntime | undefined;
declare const __REWARDED_AD_UNIT_ID__: string | undefined;

function extractPt(pt: WxTouchPoint | undefined): { x: number; y: number } | null {
  if (!pt) return null;
  const x = pt.clientX ?? pt.pageX;
  const y = pt.clientY ?? pt.pageY;
  return typeof x === "number" && typeof y === "number" ? { x, y } : null;
}

function tryLoadBundledWeChatFont(runtime: WxRuntime): void {
  try {
    const family = runtime.loadFont?.("fonts/wco-rounded.ttf") ?? null;
    if (family) {
      setRuntimeFontFamily(family);
    }
  } catch {
    // Fallback to system rounded font stack if device blocks custom TTF
  }
}

function registerWeChatOffscreenCanvasFactory(runtime: WxRuntime): void {
  setStrokeTextCanvasFactory((width, height) => {
    try {
      const offscreen = runtime.createCanvas();
      offscreen.width = width;
      offscreen.height = height;
      return offscreen as unknown as OffscreenCanvasLike;
    } catch {
      return null;
    }
  });
}

function attachWeChatLifecycleEvents(
  runtime: WxRuntime,
  app: GameApp,
  copy: CopyCatalog,
  syncCanvasBuffer: () => void,
  setPaused: (val: boolean) => void,
): void {
  runtime.onTouchStart((e) => {
    const pt = extractPt(e.touches[0]);
    if (pt) app.handlePointerDown(pt.x, pt.y, Date.now());
  });
  runtime.onTouchMove((e) => {
    const pt = extractPt(e.touches[0]);
    if (pt) app.handlePointerMove(pt.x, pt.y);
  });
  runtime.onTouchEnd((e) => {
    const pt = extractPt(e.changedTouches[0]);
    if (pt) app.handlePointerUp(pt.x, pt.y, Date.now());
  });
  runtime.onTouchCancel?.(() => app.handlePointerCancel());
  runtime.onWindowResize?.(() => syncCanvasBuffer());
  runtime.onShareAppMessage?.(() => ({ title: `${copy.gameTitle} · ${copy.shareTitle}` }));
  runtime.onHide?.(() => setPaused(true));
  runtime.onShow?.(() => setPaused(false));
}

function bootWeChatGame(): void {
  if (typeof wx === "undefined") return;

  tryLoadBundledWeChatFont(wx);
  const canvas = wx.createCanvas();
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  // Register secondary wx.createCanvas() factory AFTER main on-screen canvas creation
  registerWeChatOffscreenCanvasFactory(wx);

  const adUnitId = typeof __REWARDED_AD_UNIT_ID__ === "string" ? __REWARDED_AD_UNIT_ID__ : "";
  const platform = new WeChatPlatformAdapter({
    rewardedAdUnitId: adUnitId,
    isProductionBuild: true,
  });

  const manifest = cozyAtlasJson as unknown as CozyAtlasManifest;
  const fontMetrics = fontMetricsJson as unknown as FontMetricsTable;
  const catalog = facilitiesJson as unknown as FacilitiesCatalog;
  const copy = copyJson as unknown as CopyCatalog;
  const art = loadArtRegistry(() => wx.createImage(), manifest, "images");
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
    renderMockCapsule: false,
  });

  const syncCanvasBuffer = (): void => {
    app.refreshLayout();
    const l = app.getLayout();
    canvas.width = Math.floor(l.winW * l.dpr);
    canvas.height = Math.floor(l.winH * l.dpr);
  };
  syncCanvasBuffer();

  let paused = false;
  attachWeChatLifecycleEvents(wx, app, copy, syncCanvasBuffer, (v) => {
    paused = v;
  });

  const canvasRaf = (
    canvas as unknown as { readonly requestAnimationFrame?: (cb: () => void) => void }
  ).requestAnimationFrame?.bind(canvas);
  const raf =
    typeof requestAnimationFrame === "function"
      ? requestAnimationFrame
      : (canvasRaf ?? ((cb: () => void) => setTimeout(cb, 16)));

  const loop = (): void => {
    if (!paused) {
      const now = Date.now();
      app.tick(now);
      const l = app.getLayout();
      ctx.save();
      ctx.setTransform(l.dpr, 0, 0, l.dpr, 0, 0);
      app.render(ctx, now);
      ctx.restore();
    }
    raf(loop);
  };
  raf(loop);
}

bootWeChatGame();
