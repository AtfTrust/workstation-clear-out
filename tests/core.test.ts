import { describe, expect, it } from "vitest";
import { SeededPRNG } from "../src/core/prng/seeded-prng";
import { evaluateTileSlide } from "../src/core/topology/slide-topology";
import { TrayMachine } from "../src/core/tray/tray-machine";

describe("Core logic baseline", () => {
  it("verifies deterministic PRNG, 2.5D slide check, and 7+1 tray reservation", () => {
    const a = new SeededPRNG(2026);
    const b = new SeededPRNG(2026);
    expect(a.nextInt(1, 999)).toBe(b.nextInt(1, 999));

    const check = evaluateTileSlide(
      "t1",
      [
        { id: "t1", itemType: "coffee_cup", layer: 0, x: 100, y: 100, width: 76, height: 76, direction: "RIGHT" },
        { id: "t2", itemType: "keycap", layer: 0, x: 200, y: 100, width: 76, height: 76, direction: "RIGHT" }
      ],
      { width: 560, height: 640 }
    );
    expect(check.canSlide).toBe(false);
    expect(check.blockerIds).toEqual(["t2"]);

    const tray = new TrayMachine();
    tray.reserveSlot({ tileId: "c1", itemType: "coffee_cup" });
    tray.reserveSlot({ tileId: "c2", itemType: "coffee_cup" });
    tray.reserveSlot({ tileId: "c3", itemType: "coffee_cup" });
    tray.commitArrival("c1");
    tray.commitArrival("c2");
    expect(tray.commitArrival("c3").eliminatedItemType).toBe("coffee_cup");
  });
});
