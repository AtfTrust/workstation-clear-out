import { describe, expect, it } from "vitest";
import { PATISSERIE_CATALOGUE } from "../src/configs";
import { craftStageSpec, verifySolvableWithBeam } from "../src/core";

describe("ReversePastryBuilder + BeamSolver 100% Zero-Booster Solvability", () => {
  const milestoneStages = [1, 2, 5, 11, 13, 16, 18, 24, 30, 35, 42, 50, 60];

  it("crafts deterministic, N%3===0, 100% zero-booster solvable stages across all 10 obstacle milestones", () => {
    for (const stageNumber of milestoneStages) {
      const spec = craftStageSpec(stageNumber, PATISSERIE_CATALOGUE);
      expect(spec.slots.length % 3).toBe(0);
      expect(spec.assignedSuitPerSlot.length).toBe(spec.slots.length);

      // Every pastry suit count must be an exact multiple of 3
      const counts = new Map<number, number>();
      for (const id of spec.assignedSuitPerSlot) {
        counts.set(id, (counts.get(id) ?? 0) + 1);
      }
      for (const [, c] of counts) {
        expect(c % 3).toBe(0);
      }

      const res = verifySolvableWithBeam(spec.slots, spec.assignedSuitPerSlot, 7, 64);
      expect(res.solvable, `Stage ${stageNumber} must be 100% zero-booster solvable`).toBe(true);
      expect(res.peakPlatter).toBeLessThanOrEqual(7);
    }
  });
});
