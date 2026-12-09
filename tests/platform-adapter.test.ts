import { describe, expect, it } from "vitest";
import { SAVE_SLOT_A_KEY } from "../src/core/save";
import { MockPlatformAdapter } from "../src/infra/mock/mock-platform-adapter";

describe("Platform adapter compliance & high availability", () => {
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

  it("alternates A/B dual save slots and throttles haptic vibration", () => {
    const adapter = new MockPlatformAdapter();
    const s0 = adapter.loadSave();
    adapter.writeSave({ ...s0, unlockedLevelIndex: 2 });
    adapter.writeSave({ ...s0, unlockedLevelIndex: 4 });

    // Corrupt slot A (seq 1) -> should still load slot B (seq 2, unlockedLevelIndex 4)!
    adapter.injectRawKey(SAVE_SLOT_A_KEY, "bad_payload");
    expect(adapter.loadSave().unlockedLevelIndex).toBe(4);

    expect(adapter.vibrateLight(1000)).toBe(true);
    expect(adapter.vibrateLight(1030)).toBe(false);
    expect(adapter.vibrateLight(1120)).toBe(true);
    expect(adapter.getVibrateTriggeredCount()).toBe(2);
  });
});
