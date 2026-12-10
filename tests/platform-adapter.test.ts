import { describe, expect, it } from "vitest";
import { SAVE_SLOT_A_KEY } from "../src/core/save";
import { CozyBgmSequencer } from "../src/infra/audio/bgm-sequencer";
import { type MinimalAudioContext, synthesizeFoleyCue } from "../src/infra/audio/foley-synth";
import { MockPlatformAdapter } from "../src/infra/mock/mock-platform-adapter";

function createFakeAudioContext(): {
  readonly ctx: MinimalAudioContext;
  readonly startedOscCount: () => number;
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
  return { ctx, startedOscCount: () => oscCount };
}

describe("Platform adapter compliance, 32-bar multi-mood BGM & workplace thrill SFX", () => {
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

  it("alternates A/B dual save slots, throttles haptics, and tracks BGM mood transitions", () => {
    const adapter = new MockPlatformAdapter();
    const s0 = adapter.loadSave();
    adapter.writeSave({ ...s0, unlockedLevelIndex: 2 });
    adapter.writeSave({ ...s0, unlockedLevelIndex: 4 });

    adapter.injectRawKey(SAVE_SLOT_A_KEY, "bad_payload");
    expect(adapter.loadSave().unlockedLevelIndex).toBe(4);

    expect(adapter.vibrateLight(1000)).toBe(true);
    expect(adapter.vibrateLight(1030)).toBe(false);
    expect(adapter.vibrateLight(1120)).toBe(true);
    expect(adapter.getVibrateTriggeredCount()).toBe(2);

    adapter.unlockAudio();
    adapter.pumpBgm(false, "rush");
    expect(adapter.isBgmRunning()).toBe(true);
    expect(adapter.getCurrentBgmMood()).toBe("rush");
    adapter.writeSave({ ...adapter.loadSave(), bgmEnabled: false });
    expect(adapter.isBgmRunning()).toBe(false);
  });

  it("synthesizes 32-bar calm/rush/boss BGM moods and all workplace thrill SFX cues", () => {
    const fake = createFakeAudioContext();
    const bgm = new CozyBgmSequencer();
    bgm.pump(fake.ctx, true, false, "calm");
    bgm.pump(fake.ctx, true, false, "rush");
    bgm.pump(fake.ctx, true, true, "boss");
    expect(fake.startedOscCount()).toBeGreaterThan(4);
    bgm.pump(fake.ctx, false, false);

    const beforeSfx = fake.startedOscCount();
    synthesizeFoleyCue(fake.ctx, "match_drawer", 3);
    synthesizeFoleyCue(fake.ctx, "coin_chime");
    synthesizeFoleyCue(fake.ctx, "urgent_stamp");
    synthesizeFoleyCue(fake.ctx, "heartbeat_warn");
    synthesizeFoleyCue(fake.ctx, "combo_cheer");
    synthesizeFoleyCue(fake.ctx, "boss_wave");
    synthesizeFoleyCue(fake.ctx, "clock_out");
    expect(fake.startedOscCount()).toBeGreaterThan(beforeSfx + 14);
  });
});
