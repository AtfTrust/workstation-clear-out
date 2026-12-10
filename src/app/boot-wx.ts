import trinketsJson from "../../assets/configs/trinkets.json";
import copyJson from "../../assets/copy/zh-CN.json";
import ch1LevelsJson from "../../assets/levels/ch1.json";
import ch2LevelsJson from "../../assets/levels/ch2.json";
import ch3LevelsJson from "../../assets/levels/ch3.json";
import ch4LevelsJson from "../../assets/levels/ch4.json";
import ch5LevelsJson from "../../assets/levels/ch5.json";
import type { AsciiLevelConfig, CopyCatalog, TrinketConfig } from "../configs/types";
import { WeChatPlatformAdapter } from "../infra/wechat/wechat-platform-adapter";
import { type ImageLike, loadArtRegistry } from "../render/assets";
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

function bootWeChatGame(): void {
  if (typeof wx === "undefined") return;

  tryLoadBundledWeChatFont(wx);
  const canvas = wx.createCanvas();
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const adUnitId = typeof __REWARDED_AD_UNIT_ID__ === "string" ? __REWARDED_AD_UNIT_ID__ : "";
  const platform = new WeChatPlatformAdapter({
    rewardedAdUnitId: adUnitId,
    isProductionBuild: true,
  });

  const art = loadArtRegistry(() => wx.createImage(), "images");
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

  const syncCanvasBuffer = (): void => {
    app.refreshLayout();
    const l = app.getLayout();
    canvas.width = Math.floor(l.winW * l.dpr);
    canvas.height = Math.floor(l.winH * l.dpr);
  };
  syncCanvasBuffer();

  wx.onTouchStart((e) => {
    const pt = extractPt(e.touches[0]);
    if (pt) app.handlePointerDown(pt.x, pt.y, Date.now());
  });
  wx.onTouchMove((e) => {
    const pt = extractPt(e.touches[0]);
    if (pt) app.handlePointerMove(pt.x, pt.y);
  });
  wx.onTouchEnd((e) => {
    const pt = extractPt(e.changedTouches[0]);
    if (pt) app.handlePointerUp(pt.x, pt.y, Date.now());
  });
  wx.onTouchCancel?.(() => app.handlePointerCancel());
  wx.onWindowResize?.(() => syncCanvasBuffer());

  wx.onShareAppMessage?.(() => {
    const stageNum = Math.max(1, app.getSession().config.stageNumber || 1);
    return {
      title: copy.shareTemplate.replace("{stage}", String(stageNum)),
    };
  });

  let paused = false;
  wx.onHide?.(() => {
    paused = true;
  });
  wx.onShow?.(() => {
    paused = false;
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
