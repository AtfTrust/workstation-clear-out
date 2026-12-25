import { describe, expect, it } from "vitest";
import type { PatisserieSaveV7 } from "../src/contracts/types";
import { PATISSERIE_CATALOGUE } from "../src/configs";
import {
  BoutiqueSim,
  consumeVitrinePastry,
  createInitialSaveV7,
  shelvePastry,
} from "../src/core";

describe("Vitrine Real Inventory Economy Invariant (Empty Shelf === ¥0)", () => {
  it("earns strictly ¥0 when all showcase vitrines are empty and emits empty_cloche sigh", () => {
    const base = createInitialSaveV7(PATISSERIE_CATALOGUE);
    const emptiedPastries = { ...base.pastries };
    for (const p of PATISSERIE_CATALOGUE.pastries) {
      const inv = emptiedPastries[p.id]!;
      emptiedPastries[p.id] = {
        ...inv,
        pantryNormalCount: 0,
        pantryGoldenCount: 0,
        vitrineNormalCount: 0,
        vitrineGoldenCount: 0,
      };
    }
    let save: PatisserieSaveV7 = { ...base, pastries: emptiedPastries };
    const sim = new BoutiqueSim(PATISSERIE_CATALOGUE, 42);
    let checkouts = 0;

    const cbs = {
      consumeVitrineItem: (stationId: number, preferGolden: boolean) => {
        const res = consumeVitrinePastry(save, PATISSERIE_CATALOGUE, stationId, preferGolden);
        if (res.sale) save = res.save;
        return res.sale;
      },
      onCheckoutDeposited: () => {
        checkouts += 1;
      },
      onPatronDiscovered: () => undefined,
    };

    sim.summonPatron(save, cbs);
    let sawEmptySigh = false;
    for (let i = 0; i < 160; i += 1) {
      sim.tick(0.2, save, cbs);
      const snap = sim.snapshot(save);
      if (snap.actors.some((a) => a.state === "EMPTY_SHELF_SIGH" && a.pendingBillCoins === 0)) {
        sawEmptySigh = true;
      }
    }

    expect(sawEmptySigh).toBe(true);
    expect(checkouts).toBe(0);
    expect(sim.getPendingRegisterCoins()).toBe(0);
  });

  it("applies exact 1.5x golden reserve multiplier when shelving and selling golden pastries", () => {
    const base = createInitialSaveV7(PATISSERIE_CATALOGUE);
    const p1 = PATISSERIE_CATALOGUE.pastriesById[1]!;
    let save: PatisserieSaveV7 = {
      ...base,
      pastries: {
        ...base.pastries,
        1: {
          ...base.pastries[1]!,
          pantryNormalCount: 0,
          pantryGoldenCount: 2,
          vitrineNormalCount: 0,
          vitrineGoldenCount: 0,
        },
        2: { ...base.pastries[2]!, vitrineNormalCount: 0, vitrineGoldenCount: 0 },
      },
    };
    const shelved = shelvePastry(save, PATISSERIE_CATALOGUE, 1);
    expect(shelved.movedQty).toBe(2);
    save = shelved.save;

    const sold = consumeVitrinePastry(save, PATISSERIE_CATALOGUE, p1.stationId, true);
    expect(sold.sale).not.toBeNull();
    expect(sold.sale?.isGolden).toBe(true);
    expect(sold.sale?.unitPrice).toBe(Math.round(p1.basePriceCoins * 1.5));
  });
});
