import { describe, expect, it } from "vitest";
import { PATISSERIE_CATALOGUE } from "../src/configs";
import { PuzzleSession, applyUtensil, craftStageSpec, isOnBoard } from "../src/core";

describe("Golden Whisk Smart Tray-Aware Pity Rescue", () => {
  it("surfaces a matching exposed tile for a 6/7 platter pair 100% of the time", () => {
    const spec = craftStageSpec(25, PATISSERIE_CATALOGUE);
    const session = new PuzzleSession(spec, { perSaucerCapacity: 3 });
    session.tick(0.6); // finish intro drop

    // Build a 6/7 platter containing 2 tiles of suit A + 4 distinct tiles
    const boardTiles = session.board.tiles.filter((t) => isOnBoard(t));
    const suitCounts = new Map<number, number[]>();
    for (const t of boardTiles) {
      const arr = suitCounts.get(t.pastryId) ?? [];
      arr.push(t.uid);
      suitCounts.set(t.pastryId, arr);
    }
    const [pairSuit, pairUids] = [...suitCounts.entries()].find(([, u]) => u.length >= 3)!;
    const fillerUids: number[] = [];
    for (const [suit, uids] of suitCounts) {
      if (suit === pairSuit) continue;
      fillerUids.push(uids[0]!);
      if (fillerUids.length === 4) break;
    }

    const pickedUids = [pairUids[0]!, pairUids[1]!, ...fillerUids];
    for (const uid of pickedUids) {
      const t = session.board.tiles.find((x) => x.uid === uid)!;
      t.zone = "platter";
      t.flightProgress = 1;
      session.platter.push(uid);
    }
    expect(session.platter.length).toBe(6);

    const applied = applyUtensil(session, "golden_whisk");
    expect(applied).toBe(true);

    // At least one exposed & clickable board tile MUST now match `pairSuit`
    const exposedMatching = session.board.tiles.filter(
      (t) => isOnBoard(t) && t.isClickable && t.pastryId === pairSuit,
    );
    expect(exposedMatching.length).toBeGreaterThanOrEqual(1);
  });
});
