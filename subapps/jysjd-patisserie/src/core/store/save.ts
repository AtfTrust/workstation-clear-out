/**
 * Deterministic Save Schema V7, Dual-Slot FNV-1a Ping-Pong Persistence,
 * Lossless `v6 -> v7` Legacy Migrator, and Pure Boutique Meta-Loop Reducers.
 */
import {
  type AudioAndUXSettingsPatch,
  type ChapterGateAdvisory,
  type ChefUtensilId,
  FLAMBE_CONFIG,
  type OrderTicketState,
  type PatisserieSaveV7,
  type PatisserieStaticCatalogue,
  type PastryId,
  type PastryInventoryEntry,
  type PatronId,
  type PostcardId,
  type StationId,
  type StationRank,
} from "../../contracts/types";
import { nextBoutiqueLevelExp } from "../boutique/sim";
import { SplitMix32, deriveSeed, fnv1a32 } from "../prng";

export const SAVE_SLOT_A_KEY = "jysjd_patisserie_save_v7_a";
export const SAVE_SLOT_B_KEY = "jysjd_patisserie_save_v7_b";
export const LEGACY_V6_PREFIX = "jysjd_save_v6_";

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem?(key: string): void;
  readonly length?: number;
  key?(index: number): string | null;
}

interface PingPongEnvelope {
  readonly v: 7;
  readonly savedAtMs: number;
  readonly checksum: number;
  readonly payload: string;
}

export function dayKeyFromMs(nowMs: number): number {
  const d = new Date(nowMs);
  return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
}

export function createInitialSaveV7(
  catalogue: PatisserieStaticCatalogue,
  nowMs = Date.now(),
): PatisserieSaveV7 {
  const stations: Record<
    StationId,
    { readonly rank: StationRank; readonly subLevel: number; readonly equippedVisualRank: 1 | 2 | 3 }
  > = {};
  for (const st of catalogue.stations) {
    const starterUnlocked = st.zone === 0 && st.unlockBoutiqueLevel === 0 && st.unlockCostCoins === 0;
    stations[st.id] = {
      rank: starterUnlocked ? 1 : 0,
      subLevel: 0,
      equippedVisualRank: 1,
    };
  }

  const pastries: Record<PastryId, PastryInventoryEntry> = {};
  for (const p of catalogue.pastries) {
    const starter = p.unlockStage === 0;
    pastries[p.id] = {
      unlocked: starter,
      recipeStarsLit: starter ? p.starsNeededToUnlock : 0,
      recipeStarsNeeded: p.starsNeededToUnlock,
      pantryNormalCount: starter ? 2 : 0,
      pantryGoldenCount: 0,
      vitrineNormalCount: starter ? 4 : 0,
      vitrineGoldenCount: 0,
      totalBakedCount: starter ? 6 : 0,
      totalSoldCount: 0,
      firstShelvedDone: starter,
      compendiumRewardClaimed: false,
    };
  }

  const initial: PatisserieSaveV7 = {
    schemaVersion: 7,
    migratedFromV6: false,
    coins: 480,
    vanillaBeans: 5,
    boutiqueLevel: 0,
    boutiqueExp: 0,
    currentStage: 1,
    maxClearedStage: 0,
    winStreak: 0,
    zone1Unlocked: false,
    zone2Unlocked: false,
    coolingSaucerTier: 0,
    lastDailyGraceDayKey: 0,
    stations,
    pastries,
    utensils: {
      pastry_tongs: 3,
      silver_spatula: 3,
      golden_whisk: 3,
      piping_torch: 2,
      sidecar_saucer: 2,
    },
    discoveredPatrons: ["chef_brioche", "cashier_gris"],
    claimedPatronRewards: [],
    unlockedPostcards: [1],
    claimedPostcardRewards: [],
    activeOrderTickets: [],
    completedOrderCount: 0,
    totalVitrineSalesCoins: 0,
    totalCheckouts: 0,
    seenObstacleGuides: [],
    tutorialCompleted: false,
    settings: {
      masterVolume: 0.85,
      sfxVolume: 0.9,
      bgmVolume: 0.55,
      muted: false,
      hapticsEnabled: true,
      pairGlintHintEnabled: true,
      activeThemeId: "belle_epoque",
    },
    lastSavedAtMs: nowMs,
  };

  return refreshOrderTickets(initial, catalogue);
}

/** Losslessly migrates legacy `jysjd_save_v6_*__patisserie` (v9.0 web) JSON into PatisserieSaveV7. */
export function migrateV6ToV7(
  rawV6: Record<string, unknown>,
  catalogue: PatisserieStaticCatalogue,
  nowMs = Date.now(),
): PatisserieSaveV7 {
  const base = createInitialSaveV7(catalogue, nowMs);
  const num = (k: string, fallback: number): number => {
    const v = rawV6[k];
    return typeof v === "number" && Number.isFinite(v) ? v : fallback;
  };

  const legacyCoins = Math.max(base.coins, Math.floor(num("coins", num("gold", base.coins))));
  const legacyStage = Math.max(1, Math.floor(num("level", num("curLevel", num("currentStage", 1)))));
  const legacyBoutiqueLv = Math.max(
    0,
    Math.min(20, Math.floor(num("shopLevel", num("storeLevel", num("boutiqueLevel", 0))))),
  );
  const legacyExp = Math.max(0, Math.floor(num("shopExp", num("storeExp", 0))));
  const legacyStreak = Math.max(0, Math.floor(num("winStreak", 0)));

  const stations = { ...base.stations };
  for (const st of catalogue.stations) {
    if (st.unlockBoutiqueLevel <= legacyBoutiqueLv && st.zone === 0) {
      stations[st.id] = { rank: 1, subLevel: 0, equippedVisualRank: 1 };
    }
  }
  const zone1Unlocked = legacyBoutiqueLv >= 4;
  const zone2Unlocked = legacyBoutiqueLv >= 6;
  if (zone1Unlocked) {
    for (const st of catalogue.stations) {
      if (st.zone === 1 && st.unlockBoutiqueLevel <= legacyBoutiqueLv) {
        stations[st.id] = { rank: 1, subLevel: 0, equippedVisualRank: 1 };
      }
    }
  }
  if (zone2Unlocked) {
    for (const st of catalogue.stations) {
      if (st.zone === 2 && st.unlockBoutiqueLevel <= legacyBoutiqueLv) {
        stations[st.id] = { rank: 1, subLevel: 0, equippedVisualRank: 1 };
      }
    }
  }

  const pastries = { ...base.pastries };
  for (const p of catalogue.pastries) {
    if (p.unlockStage > 0 && p.unlockStage < legacyStage) {
      const prev = pastries[p.id]!;
      pastries[p.id] = {
        ...prev,
        unlocked: true,
        recipeStarsLit: prev.recipeStarsNeeded,
        vitrineNormalCount: Math.max(prev.vitrineNormalCount, 3),
        firstShelvedDone: true,
      };
    }
  }

  const migrated: PatisserieSaveV7 = {
    ...base,
    migratedFromV6: true,
    coins: legacyCoins,
    boutiqueLevel: legacyBoutiqueLv,
    boutiqueExp: legacyExp,
    currentStage: legacyStage,
    maxClearedStage: Math.max(0, legacyStage - 1),
    winStreak: legacyStreak,
    zone1Unlocked,
    zone2Unlocked,
    stations,
    pastries,
    lastSavedAtMs: nowMs,
  };
  return refreshOrderTickets(migrated, catalogue);
}

function encodeEnvelope(save: PatisserieSaveV7): string {
  const payload = JSON.stringify(save);
  const env: PingPongEnvelope = {
    v: 7,
    savedAtMs: save.lastSavedAtMs,
    checksum: fnv1a32(payload),
    payload,
  };
  return JSON.stringify(env);
}

function decodeEnvelope(raw: string | null): PatisserieSaveV7 | null {
  if (!raw) return null;
  try {
    const env = JSON.parse(raw) as Partial<PingPongEnvelope>;
    if (env.v !== 7 || typeof env.payload !== "string" || typeof env.checksum !== "number") {
      return null;
    }
    if (fnv1a32(env.payload) !== env.checksum) return null;
    const parsed = JSON.parse(env.payload) as Partial<PatisserieSaveV7>;
    if (parsed.schemaVersion !== 7 || !parsed.stations || !parsed.pastries) return null;
    return parsed as PatisserieSaveV7;
  } catch {
    return null;
  }
}

export function persistSaveV7(
  storage: StorageLike,
  save: PatisserieSaveV7,
  nowMs = Date.now(),
): PatisserieSaveV7 {
  const stamped: PatisserieSaveV7 = { ...save, lastSavedAtMs: nowMs };
  const encoded = encodeEnvelope(stamped);
  const prevA = decodeEnvelope(storage.getItem(SAVE_SLOT_A_KEY));
  const prevB = decodeEnvelope(storage.getItem(SAVE_SLOT_B_KEY));
  const targetKey =
    (prevA?.lastSavedAtMs ?? -1) <= (prevB?.lastSavedAtMs ?? -1)
      ? SAVE_SLOT_A_KEY
      : SAVE_SLOT_B_KEY;
  storage.setItem(targetKey, encoded);
  return stamped;
}

export function loadSaveV7(
  storage: StorageLike,
  catalogue: PatisserieStaticCatalogue,
  nowMs = Date.now(),
): PatisserieSaveV7 {
  const a = decodeEnvelope(storage.getItem(SAVE_SLOT_A_KEY));
  const b = decodeEnvelope(storage.getItem(SAVE_SLOT_B_KEY));
  if (a && b) {
    const winner = a.lastSavedAtMs >= b.lastSavedAtMs ? a : b;
    return refreshOrderTickets(winner, catalogue);
  }
  if (a) {
    // Heal corrupted/missing sibling slot
    storage.setItem(SAVE_SLOT_B_KEY, encodeEnvelope(a));
    return refreshOrderTickets(a, catalogue);
  }
  if (b) {
    storage.setItem(SAVE_SLOT_A_KEY, encodeEnvelope(b));
    return refreshOrderTickets(b, catalogue);
  }

  // Probe legacy v6 patisserie key for lossless migration
  if (typeof storage.length === "number" && typeof storage.key === "function") {
    for (let i = 0; i < storage.length; i += 1) {
      const k = storage.key(i);
      if (k && k.startsWith(LEGACY_V6_PREFIX) && k.includes("patisserie")) {
        try {
          const parsed = JSON.parse(storage.getItem(k) ?? "") as Record<string, unknown>;
          if (parsed && typeof parsed === "object") {
            const migrated = migrateV6ToV7(parsed, catalogue, nowMs);
            persistSaveV7(storage, migrated, nowMs);
            return migrated;
          }
        } catch {
          // Ignore malformed legacy slot
        }
      }
    }
  }

  const fresh = createInitialSaveV7(catalogue, nowMs);
  persistSaveV7(storage, fresh, nowMs);
  return fresh;
}

export function grantBoutiqueExp(save: PatisserieSaveV7, expGain: number): PatisserieSaveV7 {
  if (expGain <= 0) return save;
  let level = save.boutiqueLevel;
  let exp = save.boutiqueExp + Math.round(expGain);
  while (level < 20) {
    const need = nextBoutiqueLevelExp(level);
    if (exp < need) break;
    exp -= need;
    level += 1;
  }
  return { ...save, boutiqueLevel: level, boutiqueExp: exp };
}

export function consumeVitrinePastry(
  save: PatisserieSaveV7,
  catalogue: PatisserieStaticCatalogue,
  stationId: StationId,
  preferGolden: boolean,
): {
  readonly save: PatisserieSaveV7;
  readonly sale: {
    readonly pastryId: PastryId;
    readonly isGolden: boolean;
    readonly unitPrice: number;
  } | null;
} {
  const candidates = catalogue.pastries.filter((p) => {
    if (p.stationId !== stationId) return false;
    const inv = save.pastries[p.id];
    return inv && inv.vitrineNormalCount + inv.vitrineGoldenCount > 0;
  });
  if (candidates.length === 0) return { save, sale: null };

  let chosen = candidates[0]!;
  let useGolden = false;
  if (preferGolden) {
    const goldPick = candidates.find((p) => (save.pastries[p.id]?.vitrineGoldenCount ?? 0) > 0);
    if (goldPick) {
      chosen = goldPick;
      useGolden = true;
    }
  }
  const inv = save.pastries[chosen.id]!;
  if (!useGolden && inv.vitrineNormalCount <= 0 && inv.vitrineGoldenCount > 0) {
    useGolden = true;
  }

  const updatedInv: PastryInventoryEntry = {
    ...inv,
    vitrineNormalCount: useGolden ? inv.vitrineNormalCount : inv.vitrineNormalCount - 1,
    vitrineGoldenCount: useGolden ? inv.vitrineGoldenCount - 1 : inv.vitrineGoldenCount,
    totalSoldCount: inv.totalSoldCount + 1,
  };
  const unitPrice = Math.round(
    chosen.basePriceCoins * (useGolden ? FLAMBE_CONFIG.goldenReserveValueMultiplier : 1),
  );

  return {
    save: {
      ...save,
      pastries: { ...save.pastries, [chosen.id]: updatedInv },
    },
    sale: { pastryId: chosen.id, isGolden: useGolden, unitPrice },
  };
}

export function shelvePastry(
  save: PatisserieSaveV7,
  catalogue: PatisserieStaticCatalogue,
  pastryId: PastryId,
): { readonly save: PatisserieSaveV7; readonly movedQty: number } {
  const def = catalogue.pastriesById[pastryId];
  const inv = save.pastries[pastryId];
  if (!def || !inv) return { save, movedQty: 0 };
  const st = save.stations[def.stationId];
  if (!st || st.rank <= 0) return { save, movedQty: 0 };
  const totalPantry = inv.pantryNormalCount + inv.pantryGoldenCount;
  if (totalPantry <= 0) return { save, movedQty: 0 };

  const expBonus = inv.firstShelvedDone ? 0 : 40;
  const nextInv: PastryInventoryEntry = {
    ...inv,
    pantryNormalCount: 0,
    pantryGoldenCount: 0,
    vitrineNormalCount: inv.vitrineNormalCount + inv.pantryNormalCount,
    vitrineGoldenCount: inv.vitrineGoldenCount + inv.pantryGoldenCount,
    firstShelvedDone: true,
  };
  let nextSave: PatisserieSaveV7 = {
    ...save,
    pastries: { ...save.pastries, [pastryId]: nextInv },
  };
  if (expBonus > 0) nextSave = grantBoutiqueExp(nextSave, expBonus);
  return { save: nextSave, movedQty: totalPantry };
}

export function shelveAllPantry(
  save: PatisserieSaveV7,
  catalogue: PatisserieStaticCatalogue,
): {
  readonly save: PatisserieSaveV7;
  readonly moved: readonly { readonly pastryId: PastryId; readonly stationId: StationId; readonly qty: number }[];
} {
  let cur = save;
  const moved: { pastryId: PastryId; stationId: StationId; qty: number }[] = [];
  for (const p of catalogue.pastries) {
    const res = shelvePastry(cur, catalogue, p.id);
    if (res.movedQty > 0) {
      cur = res.save;
      moved.push({ pastryId: p.id, stationId: p.stationId, qty: res.movedQty });
    }
  }
  return { save: cur, moved };
}

export function upgradeStation(
  save: PatisserieSaveV7,
  catalogue: PatisserieStaticCatalogue,
  stationId: StationId,
): {
  readonly save: PatisserieSaveV7;
  readonly ok: boolean;
  readonly newRank: StationRank;
  readonly isRankEvolution: boolean;
  readonly reason?: string;
} {
  const def = catalogue.stationsById[stationId];
  const cur = save.stations[stationId];
  if (!def || !cur) return { save, ok: false, newRank: 0, isRankEvolution: false, reason: "未知工位" };
  if (def.zone === 1 && !save.zone1Unlocked) {
    return { save, ok: false, newRank: cur.rank, isRankEvolution: false, reason: "请先扩建彩绘玻璃花房厅" };
  }
  if (def.zone === 2 && !save.zone2Unlocked) {
    return { save, ok: false, newRank: cur.rank, isRankEvolution: false, reason: "请先扩建玫瑰花园冰品露台" };
  }

  // Unlocking rank 0 -> 1
  if (cur.rank === 0) {
    if (save.boutiqueLevel < def.unlockBoutiqueLevel) {
      return {
        save,
        ok: false,
        newRank: 0,
        isRankEvolution: false,
        reason: `需要沙龙等级 Lv.${def.unlockBoutiqueLevel}`,
      };
    }
    if (save.coins < def.unlockCostCoins) {
      return { save, ok: false, newRank: 0, isRankEvolution: false, reason: "金币不足" };
    }
    let next: PatisserieSaveV7 = {
      ...save,
      coins: save.coins - def.unlockCostCoins,
      stations: {
        ...save.stations,
        [stationId]: { rank: 1, subLevel: 0, equippedVisualRank: 1 },
      },
    };
    next = grantBoutiqueExp(next, def.unlockExpReward);
    return { save: next, ok: true, newRank: 1, isRankEvolution: true };
  }

  // Already max rank 3 subLevel 5
  if (cur.rank === 3 && cur.subLevel >= 5) {
    return { save, ok: false, newRank: 3, isRankEvolution: false, reason: "已升至满阶皇家鎏金殿堂" };
  }

  const rankSpec = def.ranks[cur.rank - 1]!;
  if (cur.subLevel < 5) {
    const cost = rankSpec.subLevelCosts[cur.subLevel]!;
    if (save.coins < cost) {
      return { save, ok: false, newRank: cur.rank, isRankEvolution: false, reason: "金币不足" };
    }
    const nextSub = cur.subLevel + 1;
    let next: PatisserieSaveV7 = {
      ...save,
      coins: save.coins - cost,
      stations: {
        ...save.stations,
        [stationId]: { ...cur, subLevel: nextSub },
      },
    };
    next = grantBoutiqueExp(next, Math.round(rankSpec.rankUpExpReward * 0.25));
    return { save: next, ok: true, newRank: cur.rank, isRankEvolution: false };
  }

  // Evolve rank 1 -> 2 or 2 -> 3
  const nextRank = (cur.rank + 1) as 2 | 3;
  const nextSpec = def.ranks[nextRank - 1]!;
  if (save.boutiqueLevel < nextSpec.requiredBoutiqueLevel) {
    return {
      save,
      ok: false,
      newRank: cur.rank,
      isRankEvolution: false,
      reason: `升阶需要沙龙等级 Lv.${nextSpec.requiredBoutiqueLevel}`,
    };
  }
  const evolveCost = nextSpec.subLevelCosts[0]!;
  if (save.coins < evolveCost) {
    return { save, ok: false, newRank: cur.rank, isRankEvolution: false, reason: "金币不足" };
  }
  let next: PatisserieSaveV7 = {
    ...save,
    coins: save.coins - evolveCost,
    stations: {
      ...save.stations,
      [stationId]: { rank: nextRank, subLevel: 0, equippedVisualRank: nextRank },
    },
  };
  next = grantBoutiqueExp(next, nextSpec.rankUpExpReward);
  return { save: next, ok: true, newRank: nextRank, isRankEvolution: true };
}

export function equipStationVisualRank(
  save: PatisserieSaveV7,
  stationId: StationId,
  visualRank: 1 | 2 | 3,
): PatisserieSaveV7 {
  const cur = save.stations[stationId];
  if (!cur || cur.rank < visualRank) return save;
  return {
    ...save,
    stations: {
      ...save.stations,
      [stationId]: { ...cur, equippedVisualRank: visualRank },
    },
  };
}

export function unlockBoutiqueZone(
  save: PatisserieSaveV7,
  catalogue: PatisserieStaticCatalogue,
  zone: 1 | 2,
): { readonly save: PatisserieSaveV7; readonly ok: boolean; readonly reason?: string } {
  const zDef = catalogue.zones.find((z) => z.zone === zone);
  if (!zDef) return { save, ok: false, reason: "无效扩建区" };
  if ((zone === 1 && save.zone1Unlocked) || (zone === 2 && save.zone2Unlocked)) {
    return { save, ok: false, reason: "该区域已开放" };
  }
  if (save.boutiqueLevel < zDef.requiredBoutiqueLevel) {
    return { save, ok: false, reason: `需要沙龙等级 Lv.${zDef.requiredBoutiqueLevel}` };
  }
  if (save.coins < zDef.unlockCostCoins) {
    return { save, ok: false, reason: "金币不足" };
  }
  const stations = { ...save.stations };
  // Auto-open the first signature showcase of the new zone so players immediately see life!
  const firstId = zDef.stationIds[0];
  if (firstId !== undefined && (stations[firstId]?.rank ?? 0) === 0) {
    stations[firstId] = { rank: 1, subLevel: 0, equippedVisualRank: 1 };
  }
  let next: PatisserieSaveV7 = {
    ...save,
    coins: save.coins - zDef.unlockCostCoins,
    zone1Unlocked: zone === 1 ? true : save.zone1Unlocked,
    zone2Unlocked: zone === 2 ? true : save.zone2Unlocked,
    coolingSaucerTier: zone === 2 ? 2 : Math.max(save.coolingSaucerTier, 1) as 0 | 1 | 2,
    stations,
  };
  next = grantBoutiqueExp(next, 320);
  return { save: next, ok: true };
}

export function refreshOrderTickets(
  save: PatisserieSaveV7,
  catalogue: PatisserieStaticCatalogue,
): PatisserieSaveV7 {
  const existing = save.activeOrderTickets.filter((t) => !t.completed);
  if (existing.length >= 3) return save;

  const unlockedPastries = catalogue.pastries.filter((p) => save.pastries[p.id]?.unlocked);
  const patrons = catalogue.patrons.filter((p) => p.role !== "staff");
  const utensils: readonly ChefUtensilId[] = [
    "pastry_tongs",
    "silver_spatula",
    "golden_whisk",
    "piping_torch",
    "sidecar_saucer",
  ];
  const tickets: OrderTicketState[] = [...existing];
  const usedSlots = new Set(tickets.map((t) => t.slotIndex));

  for (const slot of [0, 1, 2] as const) {
    if (usedSlots.has(slot)) continue;
    const rng = new SplitMix32(
      deriveSeed("ticket", save.completedOrderCount, save.currentStage, slot),
    );
    const patron = patrons[rng.nextInt(0, patrons.length - 1)]!;
    const rewardUtensil = utensils[rng.nextInt(0, utensils.length - 1)]!;
    const isRush = slot === 2;
    const p1 = unlockedPastries[rng.nextInt(0, Math.max(0, unlockedPastries.length - 1))] ?? catalogue.pastries[0]!;
    const p2 = unlockedPastries[rng.nextInt(0, Math.max(0, unlockedPastries.length - 1))] ?? catalogue.pastries[1]!;

    tickets.push({
      ticketId: `tk_${save.completedOrderCount}_${save.currentStage}_${slot}`,
      slotIndex: slot,
      titleZh: isRush ? `${patron.nameZh}的限时茶会急单` : `${patron.nameZh}的法式礼盒预订`,
      patronId: patron.id,
      kind: isRush ? "CATERING_RUSH" : "VITRINE_BATCH",
      requestedPastries: isRush
        ? [{ pastryId: p1.id, neededQty: 3, deliveredQty: 0 }]
        : p1.id === p2.id
          ? [{ pastryId: p1.id, neededQty: 3, deliveredQty: 0 }]
          : [
              { pastryId: p1.id, neededQty: 2, deliveredQty: 0 },
              { pastryId: p2.id, neededQty: 2, deliveredQty: 0 },
            ],
      rushStageNumber: isRush ? Math.max(1, save.currentStage) : null,
      constraint: isRush
        ? { zeroRescueRequired: true, maxPlatterAllowed: 6, minFlambeCount: 1 }
        : { zeroRescueRequired: false, maxPlatterAllowed: null, minFlambeCount: null },
      rewardCoins: (isRush ? 340 : 210) + save.boutiqueLevel * 45,
      rewardVanillaBeans: isRush ? 3 : 1,
      rewardUtensil,
      rewardUtensilQty: 1,
      completed: false,
    });
  }

  return { ...save, activeOrderTickets: tickets };
}

export function deliverVitrineTicket(
  save: PatisserieSaveV7,
  catalogue: PatisserieStaticCatalogue,
  ticketId: string,
): { readonly save: PatisserieSaveV7; readonly ok: boolean; readonly reason?: string } {
  const tk = save.activeOrderTickets.find((t) => t.ticketId === ticketId);
  if (!tk || tk.kind !== "VITRINE_BATCH") return { save, ok: false, reason: "订单不存在" };

  // Check available stock (pantry + vitrine)
  for (const req of tk.requestedPastries) {
    const inv = save.pastries[req.pastryId];
    const have =
      (inv?.pantryNormalCount ?? 0) +
      (inv?.pantryGoldenCount ?? 0) +
      (inv?.vitrineNormalCount ?? 0) +
      (inv?.vitrineGoldenCount ?? 0);
    if (have < req.neededQty) {
      return { save, ok: false, reason: "甜品库存不足，请先通过三消烘焙备货" };
    }
  }

  const pastries = { ...save.pastries };
  for (const req of tk.requestedPastries) {
    let need = req.neededQty;
    const inv = { ...pastries[req.pastryId]! };
    const takePantryN = Math.min(need, inv.pantryNormalCount);
    inv.pantryNormalCount -= takePantryN;
    need -= takePantryN;
    const takeVitrineN = Math.min(need, inv.vitrineNormalCount);
    inv.vitrineNormalCount -= takeVitrineN;
    need -= takeVitrineN;
    const takePantryG = Math.min(need, inv.pantryGoldenCount);
    inv.pantryGoldenCount -= takePantryG;
    need -= takePantryG;
    const takeVitrineG = Math.min(need, inv.vitrineGoldenCount);
    inv.vitrineGoldenCount -= takeVitrineG;
    inv.totalSoldCount += req.neededQty;
    pastries[req.pastryId] = inv;
  }

  const nextTickets = save.activeOrderTickets.filter((t) => t.ticketId !== ticketId);
  let next: PatisserieSaveV7 = {
    ...save,
    coins: save.coins + tk.rewardCoins,
    vanillaBeans: save.vanillaBeans + tk.rewardVanillaBeans,
    utensils: {
      ...save.utensils,
      [tk.rewardUtensil]: (save.utensils[tk.rewardUtensil] ?? 0) + tk.rewardUtensilQty,
    },
    pastries,
    activeOrderTickets: nextTickets,
    completedOrderCount: save.completedOrderCount + 1,
  };
  next = grantBoutiqueExp(next, 110);
  next = refreshOrderTickets(next, catalogue);
  return { save: next, ok: true };
}

export function applyStageVictory(
  save: PatisserieSaveV7,
  catalogue: PatisserieStaticCatalogue,
  params: {
    readonly stageNumber: number;
    readonly specialOrderTicketId: string | null;
    readonly harvestedNormalByPastry: Readonly<Record<PastryId, number>>;
    readonly harvestedGoldenByPastry: Readonly<Record<PastryId, number>>;
    readonly bonusCoinsEarned: number;
    readonly maxCombo: number;
  },
): {
  readonly save: PatisserieSaveV7;
  readonly coinsEarned: number;
  readonly vanillaBeansEarned: number;
  readonly newlyUnlockedPastryId: PastryId | null;
  readonly newlyUnlockedPostcardId: PostcardId | null;
  readonly grantedUtensil: ChefUtensilId | null;
  readonly clearedOrderTitleZh: string | null;
} {
  const pastries = { ...save.pastries };
  for (const [idStr, qty] of Object.entries(params.harvestedNormalByPastry)) {
    const pid = Number(idStr);
    const inv = pastries[pid];
    if (!inv || qty <= 0) continue;
    pastries[pid] = {
      ...inv,
      pantryNormalCount: inv.pantryNormalCount + qty,
      totalBakedCount: inv.totalBakedCount + qty,
    };
  }
  for (const [idStr, qty] of Object.entries(params.harvestedGoldenByPastry)) {
    const pid = Number(idStr);
    const inv = pastries[pid];
    if (!inv || qty <= 0) continue;
    pastries[pid] = {
      ...inv,
      pantryGoldenCount: inv.pantryGoldenCount + qty,
      totalBakedCount: inv.totalBakedCount + qty,
    };
  }

  // Advance recipe star development for next locked pastry
  let newlyUnlockedPastryId: PastryId | null = null;
  let newlyUnlockedPostcardId: PostcardId | null = null;
  const nextLocked = catalogue.pastries.find((p) => !pastries[p.id]?.unlocked);
  if (nextLocked) {
    const inv = pastries[nextLocked.id]!;
    const lit = Math.min(inv.recipeStarsNeeded, inv.recipeStarsLit + 1);
    const unlockedNow = lit >= inv.recipeStarsNeeded;
    pastries[nextLocked.id] = {
      ...inv,
      recipeStarsLit: lit,
      unlocked: unlockedNow,
      pantryNormalCount: inv.pantryNormalCount + (unlockedNow ? 3 : 0),
    };
    if (unlockedNow) {
      newlyUnlockedPastryId = nextLocked.id;
      if (
        nextLocked.postcardId !== null &&
        !save.unlockedPostcards.includes(nextLocked.postcardId)
      ) {
        newlyUnlockedPostcardId = nextLocked.postcardId;
      }
    }
  }

  let coinsEarned = 140 + params.stageNumber * 12 + params.bonusCoinsEarned;
  let vanillaBeansEarned = params.stageNumber % 5 === 0 ? 2 : 1;
  let grantedUtensil: ChefUtensilId | null = null;
  let clearedOrderTitleZh: string | null = null;
  let nextTickets = save.activeOrderTickets;
  let completedOrderCount = save.completedOrderCount;

  if (params.specialOrderTicketId) {
    const tk = save.activeOrderTickets.find((t) => t.ticketId === params.specialOrderTicketId);
    if (tk) {
      coinsEarned += tk.rewardCoins;
      vanillaBeansEarned += tk.rewardVanillaBeans;
      grantedUtensil = tk.rewardUtensil;
      clearedOrderTitleZh = tk.titleZh;
      nextTickets = save.activeOrderTickets.filter((t) => t.ticketId !== tk.ticketId);
      completedOrderCount += 1;
    }
  } else if ((save.winStreak + 1) % 3 === 0) {
    const cycle: readonly ChefUtensilId[] = ["golden_whisk", "silver_spatula", "pastry_tongs"];
    grantedUtensil = cycle[(save.winStreak + 1) % cycle.length]!;
  }

  const utensils = grantedUtensil
    ? { ...save.utensils, [grantedUtensil]: (save.utensils[grantedUtensil] ?? 0) + 1 }
    : save.utensils;

  const isMainStageAdvance = !params.specialOrderTicketId && params.stageNumber >= save.currentStage;
  let next: PatisserieSaveV7 = {
    ...save,
    coins: save.coins + coinsEarned,
    vanillaBeans: save.vanillaBeans + vanillaBeansEarned,
    currentStage: isMainStageAdvance ? save.currentStage + 1 : save.currentStage,
    maxClearedStage: Math.max(save.maxClearedStage, params.stageNumber),
    winStreak: save.winStreak + 1,
    pastries,
    utensils,
    unlockedPostcards: newlyUnlockedPostcardId
      ? [...save.unlockedPostcards, newlyUnlockedPostcardId]
      : save.unlockedPostcards,
    activeOrderTickets: nextTickets,
    completedOrderCount,
    tutorialCompleted: true,
  };
  next = grantBoutiqueExp(next, 95 + (newlyUnlockedPastryId ? 85 : 0));
  next = refreshOrderTickets(next, catalogue);

  return {
    save: next,
    coinsEarned,
    vanillaBeansEarned,
    newlyUnlockedPastryId,
    newlyUnlockedPostcardId,
    grantedUtensil,
    clearedOrderTitleZh,
  };
}

export function checkChapterGate(
  save: PatisserieSaveV7,
  catalogue: PatisserieStaticCatalogue,
): ChapterGateAdvisory | null {
  const milestones: readonly { stage: number; reqLv: number; stationId: StationId }[] = [
    { stage: 16, reqLv: 2, stationId: 6 },
    { stage: 31, reqLv: 4, stationId: 13 },
    { stage: 46, reqLv: 6, stationId: 19 },
  ];
  for (const m of milestones) {
    if (save.currentStage === m.stage && save.boutiqueLevel < m.reqLv) {
      const st = catalogue.stationsById[m.stationId]!;
      const rush = save.activeOrderTickets.find((t) => t.kind === "CATERING_RUSH");
      return {
        requiredBoutiqueLevel: m.reqLv,
        currentBoutiqueLevel: save.boutiqueLevel,
        targetStationId: m.stationId,
        targetStationNameZh: st.nameZh,
        cateringRushTicketId: rush?.ticketId ?? save.activeOrderTickets[0]?.ticketId ?? "",
      };
    }
  }
  return null;
}

export function claimRecipeReward(
  save: PatisserieSaveV7,
  catalogue: PatisserieStaticCatalogue,
  pastryId: PastryId,
): PatisserieSaveV7 {
  const inv = save.pastries[pastryId];
  const def = catalogue.pastriesById[pastryId];
  if (!inv || !def || !inv.unlocked || inv.compendiumRewardClaimed) return save;
  return grantBoutiqueExp(
    {
      ...save,
      coins: save.coins + def.basePriceCoins * 4,
      pastries: {
        ...save.pastries,
        [pastryId]: { ...inv, compendiumRewardClaimed: true },
      },
    },
    45,
  );
}

export function claimPatronReward(
  save: PatisserieSaveV7,
  catalogue: PatisserieStaticCatalogue,
  patronId: PatronId,
): PatisserieSaveV7 {
  if (!save.discoveredPatrons.includes(patronId) || save.claimedPatronRewards.includes(patronId)) {
    return save;
  }
  const def = catalogue.patronsById[patronId];
  if (!def) return save;
  return {
    ...save,
    coins: save.coins + def.discoveryRewardCoins,
    claimedPatronRewards: [...save.claimedPatronRewards, patronId],
  };
}

export function claimPostcardReward(
  save: PatisserieSaveV7,
  catalogue: PatisserieStaticCatalogue,
  postcardId: PostcardId,
): PatisserieSaveV7 {
  if (
    !save.unlockedPostcards.includes(postcardId) ||
    save.claimedPostcardRewards.includes(postcardId)
  ) {
    return save;
  }
  const def = catalogue.postcardsById[postcardId];
  if (!def) return save;
  return {
    ...save,
    coins: save.coins + def.rewardCoins,
    vanillaBeans: save.vanillaBeans + def.rewardVanillaBeans,
    claimedPostcardRewards: [...save.claimedPostcardRewards, postcardId],
  };
}

export function claimAllFolioRewards(
  save: PatisserieSaveV7,
  catalogue: PatisserieStaticCatalogue,
): PatisserieSaveV7 {
  let cur = save;
  for (const p of catalogue.pastries) cur = claimRecipeReward(cur, catalogue, p.id);
  for (const pat of catalogue.patrons) cur = claimPatronReward(cur, catalogue, pat.id);
  for (const pc of catalogue.postcards) cur = claimPostcardReward(cur, catalogue, pc.id);
  return cur;
}

export function updateSettings(
  save: PatisserieSaveV7,
  patch: AudioAndUXSettingsPatch,
): PatisserieSaveV7 {
  return {
    ...save,
    settings: {
      masterVolume: patch.masterVolume ?? save.settings.masterVolume,
      sfxVolume: patch.sfxVolume ?? save.settings.sfxVolume,
      bgmVolume: patch.bgmVolume ?? save.settings.bgmVolume,
      muted: patch.muted ?? save.settings.muted,
      hapticsEnabled: patch.hapticsEnabled ?? save.settings.hapticsEnabled,
      pairGlintHintEnabled: patch.pairGlintHintEnabled ?? save.settings.pairGlintHintEnabled,
      activeThemeId: patch.activeThemeId ?? save.settings.activeThemeId,
    },
  };
}
