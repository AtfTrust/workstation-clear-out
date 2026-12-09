import { ALL_ITEM_IDS, type ItemId, type PlacedTrinket, type SaveV2 } from "../configs/types";

export interface DualSlotEnvelope {
  readonly seq: number;
  readonly checksum: number;
  readonly payloadJson: string;
}

export const SAVE_SLOT_A_KEY = "wco_save_v2_a";
export const SAVE_SLOT_B_KEY = "wco_save_v2_b";
export const LEGACY_V1_SAVE_KEY = "wco_save_v1";

const VALID_ITEM_SET: ReadonlySet<string> = new Set(ALL_ITEM_IDS);

export function createDefaultSaveV2(): SaveV2 {
  return {
    schemaVersion: 2,
    unlockedLevelIndex: 0,
    completedLevelIds: [],
    tutorialCompleted: false,
    placedTrinkets: [{ id: "coffee_cup", xRatio: 0.24, yRatio: 0.66 }],
    pendingTrinketChoices: [],
    dailyBestStepsByDate: {},
    lastFreeFallbackDate: "",
    freeFallbackUsedCount: 0,
    cumulativeActiveMs: 0,
    bgmEnabled: true,
    soundEnabled: true,
    vibrationEnabled: true,
    reducedMotion: false,
    activeSession: null,
  };
}

export function computeChecksum(text: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

export function wrapSaveEnvelope(save: SaveV2, seq: number): string {
  const payloadJson = JSON.stringify(save);
  const envelope: DualSlotEnvelope = {
    seq,
    checksum: computeChecksum(payloadJson),
    payloadJson,
  };
  return JSON.stringify(envelope);
}

function sanitizePlacedTrinkets(raw: unknown): readonly PlacedTrinket[] {
  if (!Array.isArray(raw)) {
    return createDefaultSaveV2().placedTrinkets;
  }
  const clean: PlacedTrinket[] = [];
  for (const item of raw) {
    if (typeof item !== "object" || item === null) continue;
    const rec = item as Record<string, unknown>;
    const id = rec.id;
    const xRatio = rec.xRatio;
    const yRatio = rec.yRatio;
    if (
      typeof id === "string" &&
      VALID_ITEM_SET.has(id) &&
      typeof xRatio === "number" &&
      typeof yRatio === "number"
    ) {
      clean.push({ id: id as ItemId, xRatio, yRatio });
    }
  }
  return clean;
}

function parseBoundedIndex(raw: unknown, fallback: number): number {
  if (typeof raw === "number" && Number.isFinite(raw)) {
    return Math.max(0, Math.min(18, Math.trunc(raw)));
  }
  return fallback;
}

function parseBoolOr(raw: unknown, fallback: boolean): boolean {
  return typeof raw === "boolean" ? raw : fallback;
}

function parseNonNegNumber(raw: unknown): number {
  return typeof raw === "number" && Number.isFinite(raw) ? Math.max(0, raw) : 0;
}

function sanitizeSaveObject(parsed: Record<string, unknown>): SaveV2 {
  const base = createDefaultSaveV2();
  const unlocked = parseBoundedIndex(parsed.unlockedLevelIndex, base.unlockedLevelIndex);
  const completed = Array.isArray(parsed.completedLevelIds)
    ? parsed.completedLevelIds.filter((x): x is string => typeof x === "string")
    : base.completedLevelIds;
  const pending = Array.isArray(parsed.pendingTrinketChoices)
    ? parsed.pendingTrinketChoices.filter(
        (x): x is ItemId => typeof x === "string" && VALID_ITEM_SET.has(x),
      )
    : [];

  return {
    schemaVersion: 2,
    unlockedLevelIndex: unlocked,
    completedLevelIds: completed,
    tutorialCompleted: parseBoolOr(parsed.tutorialCompleted, unlocked >= 4),
    placedTrinkets: sanitizePlacedTrinkets(parsed.placedTrinkets),
    pendingTrinketChoices: pending,
    dailyBestStepsByDate: sanitizeDailyRecord(parsed.dailyBestStepsByDate),
    lastFreeFallbackDate:
      typeof parsed.lastFreeFallbackDate === "string" ? parsed.lastFreeFallbackDate : "",
    freeFallbackUsedCount: Math.trunc(parseNonNegNumber(parsed.freeFallbackUsedCount)),
    cumulativeActiveMs: parseNonNegNumber(parsed.cumulativeActiveMs),
    bgmEnabled: parseBoolOr(parsed.bgmEnabled, parseBoolOr(parsed.soundEnabled, true)),
    soundEnabled: parseBoolOr(parsed.soundEnabled, true),
    vibrationEnabled: parseBoolOr(parsed.vibrationEnabled, true),
    reducedMotion: parseBoolOr(parsed.reducedMotion, false),
    activeSession: sanitizeActiveSession(parsed.activeSession),
  };
}

function sanitizeDailyRecord(raw: unknown): Readonly<Record<string, number>> {
  if (typeof raw !== "object" || raw === null) return {};
  const result: Record<string, number> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof v === "number" && Number.isFinite(v) && v > 0) {
      result[k] = Math.trunc(v);
    }
  }
  return result;
}

function sanitizeActiveSession(raw: unknown): SaveV2["activeSession"] {
  if (typeof raw !== "object" || raw === null) return null;
  const rec = raw as Record<string, unknown>;
  if (typeof rec.levelId !== "string" || !Array.isArray(rec.actionLog)) {
    return null;
  }
  return {
    levelId: rec.levelId,
    dailyDate: typeof rec.dailyDate === "string" ? rec.dailyDate : null,
    actionLog: rec.actionLog.filter((x): x is string => typeof x === "string"),
  };
}

export function parseEnvelope(raw: string): {
  readonly seq: number;
  readonly save: SaveV2;
} | null {
  if (!raw) return null;
  try {
    const env = JSON.parse(raw) as Partial<DualSlotEnvelope>;
    if (
      typeof env.seq !== "number" ||
      typeof env.checksum !== "number" ||
      typeof env.payloadJson !== "string"
    ) {
      return null;
    }
    if (computeChecksum(payloadOrEmpty(env.payloadJson)) !== env.checksum) {
      return null;
    }
    const obj = JSON.parse(env.payloadJson) as Record<string, unknown>;
    if (obj.schemaVersion !== 2) return null;
    return { seq: env.seq, save: sanitizeSaveObject(obj) };
  } catch {
    return null;
  }
}

function payloadOrEmpty(s: string): string {
  return s;
}

export function migrateLegacyV1Save(rawV1: string): SaveV2 | null {
  if (!rawV1) return null;
  try {
    const v1 = JSON.parse(rawV1) as Record<string, unknown>;
    const base = createDefaultSaveV2();
    const oldHighest =
      typeof v1.highestUnlockedLevel === "number"
        ? Math.max(1, Math.trunc(v1.highestUnlockedLevel))
        : 1;
    const migratedIndex = Math.min(18, Math.max(0, oldHighest - 1));
    const sound = typeof v1.soundEnabled === "boolean" ? v1.soundEnabled : true;
    return {
      ...base,
      unlockedLevelIndex: migratedIndex,
      tutorialCompleted: migratedIndex >= 3,
      lastFreeFallbackDate:
        typeof v1.lastFreeFallbackDate === "string" ? v1.lastFreeFallbackDate : "",
      freeFallbackUsedCount:
        typeof v1.freeFallbackUsedCount === "number"
          ? Math.max(0, Math.trunc(v1.freeFallbackUsedCount))
          : 0,
      cumulativeActiveMs:
        typeof v1.cumulativeActiveMs === "number" ? Math.max(0, v1.cumulativeActiveMs) : 0,
      bgmEnabled: sound,
      soundEnabled: sound,
      vibrationEnabled: typeof v1.vibrationEnabled === "boolean" ? v1.vibrationEnabled : true,
    };
  } catch {
    return null;
  }
}

export function resolveDualSlotLoad(
  rawSlotA: string,
  rawSlotB: string,
  rawLegacyV1: string,
): { readonly seq: number; readonly save: SaveV2 } {
  const slotA = parseEnvelope(rawSlotA);
  const slotB = parseEnvelope(rawSlotB);

  if (slotA && slotB) {
    return slotA.seq >= slotB.seq ? slotA : slotB;
  }
  if (slotA) return slotA;
  if (slotB) return slotB;

  const migrated = migrateLegacyV1Save(rawLegacyV1);
  if (migrated) {
    return { seq: 1, save: migrated };
  }
  return { seq: 0, save: createDefaultSaveV2() };
}
