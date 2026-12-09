import { describe, expect, it } from "vitest";
import { MockPlatformAdapter } from "../src/infra/mock/mock-platform-adapter";
import { computeSafeViewportLayout } from "../src/ui/layout/safe-area-viewport";

describe("Platform adapter & safe area", () => {
  it("enforces singleton ad listener cleanup, 80ms throttle, and capsule clearance", async () => {
    const mock = new MockPlatformAdapter({ simulateAdMode: "COMPLETE" });
    await mock.requestRewardedAd("2026-12-09");
    expect(mock.getAdCreateCallCount()).toBe(1);
    expect(mock.getActiveAdListenerCount()).toBe(0);
    expect(mock.vibrateTap(100)).toBe(true);
    expect(mock.vibrateTap(140)).toBe(false);
    const layout = computeSafeViewportLayout(mock.getWindowMetrics());
    expect(layout.headerMaxRightX).toBeLessThanOrEqual(mock.getWindowMetrics().capsuleRect.left - 8);
  });
});
