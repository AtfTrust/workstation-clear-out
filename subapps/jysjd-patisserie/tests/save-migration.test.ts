import { describe, expect, it } from "vitest";
import { PATISSERIE_CATALOGUE } from "../src/configs";
import {
  SAVE_SLOT_A_KEY,
  SAVE_SLOT_B_KEY,
  type StorageLike,
  createInitialSaveV7,
  loadSaveV7,
  persistSaveV7,
} from "../src/core";

function createMockStorage(): StorageLike & { store: Map<string, string> } {
  const store = new Map<string, string>();
  return {
    store,
    get length() {
      return store.size;
    },
    key(index: number) {
      return [...store.keys()][index] ?? null;
    },
    getItem(k: string) {
      return store.get(k) ?? null;
    },
    setItem(k: string, v: string) {
      store.set(k, v);
    },
    removeItem(k: string) {
      store.delete(k);
    },
  };
}

describe("Save Schema V7 Lossless Migration & Dual-Slot FNV-1a Self-Healing", () => {
  it("losslessly migrates legacy jysjd_save_v6_*__patisserie coins, stage, and boutiqueLevel", () => {
    const storage = createMockStorage();
    storage.setItem(
      "jysjd_save_v6_default__patisserie",
      JSON.stringify({ coins: 3450, level: 18, shopLevel: 5, shopExp: 120, winStreak: 4 }),
    );

    const loaded = loadSaveV7(storage, PATISSERIE_CATALOGUE, 1700000000000);
    expect(loaded.schemaVersion).toBe(7);
    expect(loaded.migratedFromV6).toBe(true);
    expect(loaded.coins).toBe(3450);
    expect(loaded.currentStage).toBe(18);
    expect(loaded.boutiqueLevel).toBe(5);
    expect(loaded.zone1Unlocked).toBe(true);
  });

  it("self-heals cleanly from sibling ping-pong slot when slot A checksum is corrupted", () => {
    const storage = createMockStorage();
    const s1 = { ...createInitialSaveV7(PATISSERIE_CATALOGUE, 1000), coins: 1200 };
    persistSaveV7(storage, s1, 1000);
    const s2 = { ...s1, coins: 2400 };
    persistSaveV7(storage, s2, 2000);

    // Corrupt slot A
    storage.setItem(SAVE_SLOT_A_KEY, '{"v":7,"savedAtMs":9999,"checksum":123,"payload":"corrupt"}');
    const recovered = loadSaveV7(storage, PATISSERIE_CATALOGUE, 3000);
    expect(recovered.coins).toBe(2400);
    // Slot A should now be healed to match valid slot B
    expect(storage.getItem(SAVE_SLOT_A_KEY)).toBe(storage.getItem(SAVE_SLOT_B_KEY));
  });
});
