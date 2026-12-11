import { afterEach, describe, expect, it } from "vitest";
import { ALL_AUDIO_CUE_IDS } from "../src/configs/types";
import { SAVE_SLOT_A_KEY } from "../src/core/save";
import { CozyBgmSequencer } from "../src/infra/audio/bgm-sequencer";
import { type MinimalAudioContext, synthesizeFoleyCue } from "../src/infra/audio/foley-synth";
import type { PlatformAdapter, RectBox } from "../src/infra/interfaces/platform-adapter";
import { MockPlatformAdapter } from "../src/infra/mock/mock-platform-adapter";
import { WebPlatformAdapter } from "../src/infra/web/web-platform-adapter";
import { WeChatPlatformAdapter } from "../src/infra/wechat/wechat-platform-adapter";

function createFakeAudioContext(): {
  readonly ctx: MinimalAudioContext;
  readonly startedOscCount: () => number;
  readonly advanceTime: (sec: number) => void;
} {
  let oscCount = 0;
  let now = 0.5;
  const dummyParam = {
    setValueAtTime: () => {},
    exponentialRampToValueAtTime: () => {},
    linearRampToValueAtTime: () => {},
  };
  const dummyNode = { connect: () => {} };
  const ctx: MinimalAudioContext = {
    get currentTime() {
      return now;
    },
    sampleRate: 22050,
    state: "running",
    destination: dummyNode,
    createDynamicsCompressor: () => ({
      threshold: dummyParam,
      knee: dummyParam,
      ratio: dummyParam,
      attack: dummyParam,
      release: dummyParam,
      connect: () => {},
    }),
    createOscillator: () => ({
      type: "sine",
      frequency: dummyParam,
      connect: () => {},
      start: () => {
        oscCount += 1;
        now += 0.001;
      },
      stop: () => {},
    }),
    createGain: () => ({
      gain: dummyParam,
      connect: () => {},
    }),
    createBiquadFilter: () => ({
      type: "bandpass",
      frequency: dummyParam,
      connect: () => {},
    }),
    createBuffer: (_c, len) => ({
      getChannelData: () => new Float32Array(len),
    }),
    createBufferSource: () => ({
      buffer: null,
      connect: () => {},
      start: () => {},
      stop: () => {},
    }),
  };
  return {
    ctx,
    startedOscCount: () => oscCount,
    advanceTime: (sec: number) => {
      now += sec;
    },
  };
}

describe("PlatformAdapter getMenuButtonRect, SaveV4 persistence & 23-cue teashop audio", () => {
  afterEach(() => {
    (globalThis as Record<string, unknown>).wx = undefined;
  });

  it("enforces single ad singleton, zero listener leaks, and 1/day free no-fill fallback", async () => {
    const adapter = new MockPlatformAdapter({ simulateAdMode: "COMPLETE" });
    const first = await adapter.requestRewardedAd("2026-12-09");
    expect(first).toEqual({ granted: true, source: "COMPLETED" });
    expect(adapter.getAdCreateCallCount()).toBe(1);
    expect(adapter.getActiveAdListenerCount()).toBe(0);

    adapter.setAdMode("EARLY_CLOSE");
    const early = await adapter.requestRewardedAd("2026-12-09");
    expect(early).toEqual({ granted: false, reason: "USER_CLOSED_EARLY" });
    expect(adapter.getActiveAdListenerCount()).toBe(0);

    adapter.setAdMode("NO_FILL");
    const freeRescue = await adapter.requestRewardedAd("2026-12-09");
    expect(freeRescue).toEqual({ granted: true, source: "NO_FILL_FREE_FALLBACK" });

    const secondNoFillSameDay = await adapter.requestRewardedAd("2026-12-09");
    expect(secondNoFillSameDay).toEqual({ granted: false, reason: "QUOTA_EXHAUSTED" });

    const nextDayRescue = await adapter.requestRewardedAd("2026-12-10");
    expect(nextDayRescue).toEqual({ granted: true, source: "NO_FILL_FREE_FALLBACK" });
  });

  it("supports getMenuButtonRect across WeChat, Web, and Mock multi-device fixtures", () => {
    const mock: PlatformAdapter = new MockPlatformAdapter({
      windowWidth: 375,
      windowHeight: 812,
      menuButtonRect: { left: 281, top: 48, width: 87, height: 32, right: 368, bottom: 80 },
    });
    expect(mock.getMenuButtonRect()).toEqual({
      left: 281,
      top: 48,
      width: 87,
      height: 32,
      right: 368,
      bottom: 80,
    });
    expect(mock.getWindowMetrics().capsuleRect).toEqual(mock.getMenuButtonRect());

    const nextRect: RectBox = {
      left: 266,
      top: 44,
      width: 87,
      height: 32,
      right: 353,
      bottom: 76,
    };
    (mock as MockPlatformAdapter).setViewportSize(360, 800, 3);
    (mock as MockPlatformAdapter).setMenuButtonRect(nextRect);
    expect(mock.getWindowMetrics().windowWidth).toBe(360);
    expect(mock.getWindowMetrics().capsuleRect).toEqual(nextRect);

    let wxCapsuleCalls = 0;
    (globalThis as Record<string, unknown>).wx = {
      getStorageSync: () => "",
      setStorageSync: () => {},
      vibrateShort: () => {},
      getWindowInfo: () => ({ windowWidth: 390, windowHeight: 844, pixelRatio: 3 }),
      getMenuButtonBoundingClientRect: () => {
        wxCapsuleCalls += 1;
        return { left: 296, top: 50, width: 87, height: 32, right: 383, bottom: 82 };
      },
    };
    const wxAdapter = new WeChatPlatformAdapter({
      rewardedAdUnitId: "",
      isProductionBuild: false,
    });
    expect(wxAdapter.getMenuButtonRect()).toEqual({
      left: 296,
      top: 50,
      width: 87,
      height: 32,
      right: 383,
      bottom: 82,
    });
    expect(wxAdapter.getWindowMetrics().capsuleRect.left).toBe(296);
    expect(wxCapsuleCalls).toBe(2);

    (globalThis as Record<string, unknown>).wx = {
      getStorageSync: () => "",
      setStorageSync: () => {},
      vibrateShort: () => {},
      getWindowInfo: () => ({ windowWidth: 390, windowHeight: 844, pixelRatio: 3 }),
      getMenuButtonBoundingClientRect: () => {
        throw new Error("menu button unavailable");
      },
    };
    expect(wxAdapter.getMenuButtonRect()).toEqual({
      left: 291,
      top: 48,
      width: 87,
      height: 32,
      right: 378,
      bottom: 80,
    });

    const webAdapter = new WebPlatformAdapter();
    expect(webAdapter.getMenuButtonRect().width).toBe(87);
    expect(webAdapter.getWindowMetrics().capsuleRect).toEqual(webAdapter.getMenuButtonRect());
  });

  it("alternates SaveV4 A/B dual save slots, throttles haptics, and tracks BGM mood transitions", () => {
    const adapter = new MockPlatformAdapter();
    const s0 = adapter.loadSave();
    expect(s0.schemaVersion).toBe(4);

    adapter.writeSave({
      ...s0,
      coins: 1850,
      sugarGems: 45,
      shopLevel: 3,
      unlockedLevelIndex: 2,
      inventory: { undo: 4, shuffle: 3, moveOut: 2, expandSlot: 1, eliminatePair: 1 },
    });
    adapter.writeSave({
      ...s0,
      coins: 2400,
      sugarGems: 60,
      shopLevel: 4,
      unlockedLevelIndex: 5,
      inventory: { undo: 5, shuffle: 3, moveOut: 2, expandSlot: 1, eliminatePair: 1 },
    });

    adapter.injectRawKey(SAVE_SLOT_A_KEY, "corrupted_payload");
    const loaded = adapter.loadSave();
    expect(loaded.schemaVersion).toBe(4);
    expect(loaded.unlockedLevelIndex).toBe(5);
    expect(loaded.coins).toBe(2400);
    expect(loaded.sugarGems).toBe(60);
    expect(loaded.inventory.moveOut).toBe(2);

    expect(adapter.vibrateLight(1000)).toBe(true);
    expect(adapter.vibrateLight(1030)).toBe(false);
    expect(adapter.vibrateLight(1120)).toBe(true);
    expect(adapter.getVibrateTriggeredCount()).toBe(2);

    adapter.unlockAudio();
    adapter.pumpBgm(false, "shop");
    expect(adapter.isBgmRunning()).toBe(true);
    expect(adapter.getCurrentBgmMood()).toBe("shop");
    adapter.pumpBgm(false, "rush");
    expect(adapter.getCurrentBgmMood()).toBe("rush");
    adapter.writeSave({ ...adapter.loadSave(), bgmEnabled: false });
    expect(adapter.isBgmRunning()).toBe(false);
  });

  it("synthesizes shop/calm/rush/boss BGM moods and all 23 teashop AudioCueIds", () => {
    const fake = createFakeAudioContext();
    const bgm = new CozyBgmSequencer();
    bgm.pump(fake.ctx, true, false, "shop");
    fake.advanceTime(0.6);
    bgm.pump(fake.ctx, true, false, "calm");
    fake.advanceTime(0.6);
    bgm.pump(fake.ctx, true, false, "rush");
    fake.advanceTime(0.6);
    bgm.pump(fake.ctx, true, true, "boss");
    expect(fake.startedOscCount()).toBeGreaterThan(15);
    bgm.pump(fake.ctx, false, false);

    expect(ALL_AUDIO_CUE_IDS).toHaveLength(23);
    for (const cueId of ALL_AUDIO_CUE_IDS) {
      const before = fake.startedOscCount();
      synthesizeFoleyCue(fake.ctx, cueId, 3);
      if (cueId !== "slide_cloth") {
        expect(fake.startedOscCount()).toBeGreaterThan(before);
      }
    }
  });
});
