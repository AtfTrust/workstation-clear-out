import { describe, expect, it } from "vitest";
import fontMetricsJson from "../assets/configs/font-metrics.json";
import type { FontMetricsTable, LayoutRect, ViewportSize } from "../src/configs/types";
import {
  computeCozyLayout,
  makeLayoutRect,
  measureStrokeTextBox,
  rectContains,
  rectsIntersect,
} from "../src/core/cozy-layout";

const REAL_FONT_METRICS: FontMetricsTable = fontMetricsJson as FontMetricsTable;

const FALLBACK_FONT_METRICS: FontMetricsTable = {
  unitsPerEm: 1000,
  ascender: 880,
  descender: -120,
  defaultAdvanceWidth: 1000,
  advanceWidths: {},
};

interface DeviceCapsuleFixture {
  readonly label: string;
  readonly viewport: ViewportSize;
  readonly capsuleRect: LayoutRect;
  readonly expectedClearancePx?: number;
}

function makeCapsuleFromRight(
  screenWidth: number,
  top: number,
  rightMargin: number,
  width = 87,
  height = 32,
): LayoutRect {
  return makeLayoutRect(screenWidth - rightMargin - width, top, width, height);
}

const DEVICE_FIXTURES: readonly DeviceCapsuleFixture[] = [
  {
    label: "iPhone 13/14 Reference (390x844, right=12)",
    viewport: { width: 390, height: 844 },
    capsuleRect: makeCapsuleFromRight(390, 48, 12),
    expectedClearancePx: 37.5,
  },
  {
    label: "iPhone 13/14 WeChat Real (390x844, right=7)",
    viewport: { width: 390, height: 844 },
    capsuleRect: makeCapsuleFromRight(390, 48, 7),
    expectedClearancePx: 37.5,
  },
  {
    label: "iPhone X/12 Mini (375x812, right=7)",
    viewport: { width: 375, height: 812 },
    capsuleRect: makeCapsuleFromRight(375, 44, 7),
    expectedClearancePx: 36.0,
  },
  {
    label: "Android Narrow (360x800, right=7)",
    viewport: { width: 360, height: 800 },
    capsuleRect: makeCapsuleFromRight(360, 40, 7),
    expectedClearancePx: 35.5,
  },
  {
    label: "iPhone SE Wide Aspect Clamp (375x667, right=7)",
    viewport: { width: 375, height: 667 },
    capsuleRect: makeCapsuleFromRight(375, 26, 7),
  },
];

function assertRectAvoidsList(rect: LayoutRect, blockers: readonly LayoutRect[]): void {
  for (const blocker of blockers) {
    expect(rectsIntersect(rect, blocker)).toBe(false);
  }
}

function assertZeroShelfTagCollisions(layout: ReturnType<typeof computeCozyLayout>): void {
  const tags = layout.shop.shelfTags;
  const faces = Object.values(layout.shop.duckFaces);
  const uiBlocks = [
    layout.shop.hud.containerRect,
    layout.shop.entries.containerRect,
    layout.shop.dock.containerRect,
    layout.shop.play.containerRect,
  ];

  tags.forEach((tagA, idx) => {
    expect(rectContains(layout.stageRect, tagA.rect, 0.5)).toBe(true);
    assertRectAvoidsList(tagA.rect, faces);
    assertRectAvoidsList(tagA.rect, uiBlocks);
    assertRectAvoidsList(
      tagA.rect,
      tags.slice(idx + 1).map((t) => t.rect),
    );
  });
}

function assertZeroTextHostOverflow(layout: ReturnType<typeof computeCozyLayout>): void {
  expect(layout.textHosts.length).toBeGreaterThan(20);
  for (const item of layout.textHosts) {
    expect(rectContains(item.hostRect, item.textRect, 0.5)).toBe(true);
    expect(rectContains(layout.stageRect, item.textRect, 0.5)).toBe(true);
  }
}

describe("Gate 8 · Cozy 4-View Pure Layout Engine & Real-Device Capsule Fixtures", () => {
  it("matches 390x844 prototype geometry, SafeSourceWindow, stroke-text boxes, and 37.5px clearance", () => {
    const refFixture = DEVICE_FIXTURES[0];
    if (!refFixture) throw new Error("Missing reference fixture");

    const layout = computeCozyLayout(
      refFixture.viewport,
      refFixture.capsuleRect,
      {
        boardTiles: [
          { id: "b0", x: 46, y: 148 },
          { id: "b1", x: 96, y: 148 },
        ],
        holdCount: 2,
      },
      REAL_FONT_METRICS,
    );

    expect(layout.scaleS).toBeCloseTo(844 / 1344, 6);
    expect(layout.bgOffX).toBeCloseTo((-8 * 844) / 1344, 4);
    expect(layout.shop.openSign.rect.width).toBe(20);
    expect(layout.shop.openSign.rect.height).toBe(12);
    expect(layout.shop.hud.capsuleGapPx).toBe(29);
    expect(layout.shop.dock.containerRect.width).toBe(224);
    expect(layout.shop.play.containerRect.width).toBe(128);
    expect(layout.shop.play.containerRect.height).toBe(64);

    expect(layout.upgrade.panelRect.top).toBe(372);
    expect(layout.upgrade.panelRect.height).toBe(462);
    expect(layout.upgrade.tabActiveRect.top).toBe(328);
    expect(layout.upgrade.peekDuckRect.top).toBe(318.8);
    expect(layout.upgrade.shopkeeperFaceBottomPx).toBe(281.3);
    expect(layout.upgrade.shopkeeperClearancePx).toBe(37.5);
    expect(layout.upgrade.cards[0]?.cardRect.height).toBe(116);
    expect(
      (layout.upgrade.cards[1]?.cardRect.top ?? 0) -
        (layout.upgrade.cards[0]?.cardRect.bottom ?? 0),
    ).toBe(10);

    expect(layout.match3.matRect).toEqual(makeLayoutRect(24, 128, 342, 312));
    expect(layout.match3.tileWidth).toBe(48);
    expect(layout.match3.tileHeight).toBe(52);
    expect(layout.match3.tray.containerRect).toEqual(makeLayoutRect(14, 642, 362, 64));
    expect(layout.match3.tray.slotWells.length).toBe(7);
    expect(layout.match3.tools[0]?.btnRect.width).toBe(102);
    expect(layout.match3.tools[0]?.btnRect.height).toBe(56);
    expect(layout.match3.hold.activeSlotRects.map((r) => r.left)).toEqual([145, 197]);
    expect(layout.match3.boardTiles.length).toBe(2);

    expect(layout.unlock.raysRect.width).toBe(470);
    expect(layout.unlock.titleTextBox.totalOuterStrokeW).toBe(16);
    expect(layout.unlock.confirmBtnRect.width).toBe(200);
    expect(layout.unlock.confirmBtnRect.height).toBe(62);
    expect(layout.unlock.sparkles.length).toBe(4);
  });

  for (const fixture of DEVICE_FIXTURES) {
    it(`enforces capsule gap >= 17px, face clearance >= 35px, 0 collisions, and 0 text overflow on ${fixture.label}`, () => {
      const layout = computeCozyLayout(
        fixture.viewport,
        fixture.capsuleRect,
        { holdCount: 3 },
        REAL_FONT_METRICS,
      );

      expect(layout.shop.bgRect.left).toBeLessThanOrEqual(layout.stageRect.left);
      expect(layout.shop.bgRect.right).toBeGreaterThanOrEqual(layout.stageRect.right - 0.1);
      expect(layout.shop.hud.capsuleGapPx).toBeGreaterThanOrEqual(17);
      expect(layout.match3.topBar.capsuleGapPx).toBeGreaterThanOrEqual(16);
      expect(layout.unlock.capsuleGapPx).toBeGreaterThanOrEqual(16);
      expect(layout.shop.play.containerRect.left).toBeGreaterThan(
        layout.shop.dock.containerRect.right,
      );

      expect(layout.upgrade.shopkeeperClearancePx).toBeGreaterThanOrEqual(35);
      if (fixture.expectedClearancePx !== undefined) {
        expect(layout.upgrade.shopkeeperClearancePx).toBe(fixture.expectedClearancePx);
      }

      assertZeroShelfTagCollisions(layout);
      assertZeroTextHostOverflow(layout);
    });
  }

  it("handles desktop wide centered 9:16 stage, fallback metrics, decor tab, and extreme wallet strings", () => {
    const desktopViewport: ViewportSize = { width: 1280, height: 800 };
    const stageW = Math.round((800 * 9) / 16);
    const stageLeft = Math.round((1280 - stageW) / 2);
    const capsule = makeLayoutRect(stageLeft + stageW - 7 - 87, 40, 87, 32);

    const layout = computeCozyLayout(
      desktopViewport,
      capsule,
      {
        activeDrawerTab: "decor",
        activeFilter: "drink",
        coinsLabel: "999.9K",
        sugarGemsLabel: "99.9K",
        holdCount: 1,
      },
      FALLBACK_FONT_METRICS,
    );

    expect(layout.isDesktopWide).toBe(true);
    expect(layout.stageRect.width).toBe(stageW);
    expect(layout.stageRect.left).toBe(stageLeft);
    expect(layout.upgrade.tabActiveLabel).toBe("装修");
    expect(layout.upgrade.tabIdleLabel).toBe("升级");
    expect(layout.upgrade.chips.find((c) => c.id === "drink")?.active).toBe(true);
    expect(layout.match3.hold.activeSlotRects.length).toBe(1);
    expect(measureStrokeTextBox("", 16, 4, FALLBACK_FONT_METRICS).glyphWidth).toBe(0);
    assertZeroTextHostOverflow(layout);

    const widePortrait = computeCozyLayout(
      { width: 380, height: 640 },
      makeCapsuleFromRight(380, 24, 7),
      {},
      REAL_FONT_METRICS,
    );
    expect(widePortrait.isDesktopWide).toBe(false);
    expect(widePortrait.shop.bgRect.right).toBeGreaterThanOrEqual(widePortrait.stageRect.right);
    expect(widePortrait.upgrade.shopkeeperClearancePx).toBeGreaterThanOrEqual(35);
    assertZeroTextHostOverflow(widePortrait);
  });
});
