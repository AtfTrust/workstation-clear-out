import {
  ALL_DECOR_IDS,
  ALL_DUNGEON_MISSION_IDS,
  ALL_FACILITY_IDS,
  ALL_ITEM_IDS,
  CORE_ITEM_IDS,
  type DailyTaskStateRecord,
  type DecorId,
  type DungeonMissionId,
  type DungeonProgressRecord,
  type FacilityId,
  type FacilityProgress,
  type ItemId,
  type PropInventory,
  type SaveV4,
  type SegmentCount,
} from "../configs/types";

export interface DualSlotEnvelope {
  readonly seq: number;
  readonly checksum: number;
  readonly payloadJson: string;
}

export const SAVE_SLOT_A_KEY = "wco_save_v4_a";
export const SAVE_SLOT_B_KEY = "wco_save_v4_b";
export const LEGACY_V2_SLOT_A_KEY = "wco_save_v2_a";
export const LEGACY_V2_SLOT_B_KEY = "wco_save_v2_b";
export const LEGACY_V1_SAVE_KEY = "wco_save_v1";

export const MAX_CAMPAIGN_STAGES = 80;
export const STARTER_COINS = 600;
export const STARTER_SUGAR_GEMS = 30;

export const STARTER_INVENTORY: PropInventory = {
  undo: 3,
  shuffle: 2,
  moveOut: 1,
  expandSlot: 1,
  eliminatePair: 1,
};

const VALID_ITEM_SET: ReadonlySet<string> = new Set(ALL_ITEM_IDS);
const VALID_DECOR_SET: ReadonlySet<string> = new Set(ALL_DECOR_IDS);
const VALID_DUNGEON_MISSION_SET: ReadonlySet<string> = new Set(ALL_DUNGEON_MISSION_IDS);

export function createDefaultFacilitiesProgress(): Readonly<Record<FacilityId, FacilityProgress>> {
  return {
    teabar: { level: 1, segmentsLit: 0 },
    bento: { level: 1, segmentsLit: 0 },
    water: { level: 1, segmentsLit: 0 },
    cooler: { level: 1, segmentsLit: 0 },
    dessert: { level: 1, segmentsLit: 0 },
    snack: { level: 1, segmentsLit: 0 },
  };
}

export function createDefaultSaveV4(): SaveV4 {
  return {
    schemaVersion: 4,
    coins: STARTER_COINS,
    sugarGems: STARTER_SUGAR_GEMS,
    shopLevel: 1,
    facilities: createDefaultFacilitiesProgress(),
    unlockedItems: [...CORE_ITEM_IDS],
    decorIds: ["mint_awning"],
    equippedDecorIds: ["mint_awning"],
    checkInDay: 0,
    lastCheckInDate: "",
    taskClaimsByDate: {},
    inventory: { ...STARTER_INVENTORY },
    unlockedLevelIndex: 0,
    completedLevelIds: [],
    bestStarsByLevel: {},
    dailyBestStepsByDate: {},
    lastFreeFallbackDate: "",
    freeFallbackUsedCount: 0,
    cumulativeActiveMs: 0,
    tutorialCompleted: false,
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

export function wrapSaveEnvelope(save: Readonly<SaveV4>, seq: number): string {
  const payloadJson = JSON.stringify(save);
  const envelope: DualSlotEnvelope = {
    seq,
    checksum: computeChecksum(payloadJson),
    payloadJson,
  };
  return JSON.stringify(envelope);
}

function parseBoundedInt(raw: unknown, min: number, max: number, fallback: number): number {
  if (typeof raw === "number" && Number.isFinite(raw)) {
    return Math.max(min, Math.min(max, Math.trunc(raw)));
  }
  return fallback;
}

function parseNonNegNumber(raw: unknown, fallback = 0): number {
  return typeof raw === "number" && Number.isFinite(raw) ? Math.max(0, raw) : fallback;
}

function parseBoolOr(raw: unknown, fallback: boolean): boolean {
  return typeof raw === "boolean" ? raw : fallback;
}

function parseStringOr(raw: unknown, fallback = ""): string {
  return typeof raw === "string" ? raw : fallback;
}

function sanitizeSegmentCount(raw: unknown): SegmentCount {
  const n = parseBoundedInt(raw, 0, 5, 0);
  return n as SegmentCount;
}

function sanitizeSingleFacility(raw: unknown): FacilityProgress {
  if (typeof raw !== "object" || raw === null) {
    return { level: 1, segmentsLit: 0 };
  }
  const rec = raw as Record<string, unknown>;
  return {
    level: parseBoundedInt(rec.level, 1, 99, 1),
    segmentsLit: sanitizeSegmentCount(rec.segmentsLit),
  };
}

function sanitizeFacilities(raw: unknown): Readonly<Record<FacilityId, FacilityProgress>> {
  const base = createDefaultFacilitiesProgress();
  if (typeof raw !== "object" || raw === null) return base;
  const rec = raw as Record<string, unknown>;
  return {
    teabar: sanitizeSingleFacility(rec.teabar),
    bento: sanitizeSingleFacility(rec.bento),
    water: sanitizeSingleFacility(rec.water),
    cooler: sanitizeSingleFacility(rec.cooler),
    dessert: sanitizeSingleFacility(rec.dessert),
    snack: sanitizeSingleFacility(rec.snack),
  };
}

function sanitizeUnlockedItems(raw: unknown): readonly ItemId[] {
  const items = new Set<ItemId>(CORE_ITEM_IDS);
  if (Array.isArray(raw)) {
    for (const entry of raw) {
      if (typeof entry === "string" && VALID_ITEM_SET.has(entry)) {
        items.add(entry as ItemId);
      }
    }
  }
  return [...items];
}

function sanitizeDecorList(raw: unknown, ensureDefault: boolean): readonly DecorId[] {
  const out = new Set<DecorId>(ensureDefault ? ["mint_awning"] : []);
  if (Array.isArray(raw)) {
    for (const entry of raw) {
      if (typeof entry === "string" && VALID_DECOR_SET.has(entry)) {
        out.add(entry as DecorId);
      }
    }
  }
  return [...out];
}

function sanitizeInventoryV4(raw: unknown): PropInventory {
  if (typeof raw !== "object" || raw === null) {
    return { ...STARTER_INVENTORY };
  }
  const rec = raw as Record<string, unknown>;
  const legacyRescue =
    Math.trunc(parseNonNegNumber(rec.magnet, 0)) + Math.trunc(parseNonNegNumber(rec.expand, 0));
  const fallbackMoveOut = legacyRescue > 0 ? legacyRescue : STARTER_INVENTORY.moveOut;
  return {
    undo: Math.trunc(parseNonNegNumber(rec.undo, STARTER_INVENTORY.undo)),
    shuffle: Math.trunc(parseNonNegNumber(rec.shuffle, STARTER_INVENTORY.shuffle)),
    moveOut: Math.trunc(parseNonNegNumber(rec.moveOut, fallbackMoveOut)),
    expandSlot: Math.trunc(parseNonNegNumber(rec.expandSlot, 0)),
    eliminatePair: Math.trunc(parseNonNegNumber(rec.eliminatePair, 0)),
  };
}

function sanitizeDungeonProgress(raw: unknown): DungeonProgressRecord | undefined {
  if (typeof raw !== "object" || raw === null) return undefined;
  const rec = raw as Record<string, unknown>;
  const cycle = parseBoundedInt(rec.cycle, 1, 9999, 1);
  const claimed = new Set<DungeonMissionId>();
  if (Array.isArray(rec.claimedMissions)) {
    for (const entry of rec.claimedMissions) {
      if (typeof entry === "string" && VALID_DUNGEON_MISSION_SET.has(entry)) {
        claimed.add(entry as DungeonMissionId);
      }
    }
  }
  return {
    cycle,
    claimedMissions: [...claimed],
  };
}

function sanitizeStarsRecord(
  raw: unknown,
  completedIds: readonly string[],
): Readonly<Record<string, 1 | 2 | 3>> {
  const out: Record<string, 1 | 2 | 3> = {};
  for (const id of completedIds) {
    out[id] = 2;
  }
  if (typeof raw !== "object" || raw === null) return out;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (v === 1 || v === 2 || v === 3) {
      out[k] = v;
    }
  }
  return out;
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

function sanitizeTaskClaims(raw: unknown): Readonly<Record<string, readonly string[]>> {
  if (typeof raw !== "object" || raw === null) return {};
  const out: Record<string, readonly string[]> = {};
  for (const [dateKey, list] of Object.entries(raw as Record<string, unknown>)) {
    if (Array.isArray(list)) {
      out[dateKey] = list.filter((x): x is string => typeof x === "string");
    }
  }
  return out;
}

function sanitizeDailyTaskState(raw: unknown): DailyTaskStateRecord | undefined {
  if (typeof raw !== "object" || raw === null) return undefined;
  const rec = raw as Record<string, unknown>;
  if (typeof rec.date !== "string" || rec.date.trim().length === 0) {
    return undefined;
  }
  return {
    date: rec.date.trim(),
    stagesCleared: Math.trunc(parseNonNegNumber(rec.stagesCleared, 0)),
    segmentsUpgraded: Math.trunc(parseNonNegNumber(rec.segmentsUpgraded, 0)),
    triosMatched: Math.trunc(parseNonNegNumber(rec.triosMatched, 0)),
  };
}

function sanitizePositiveIntOpt(raw: unknown): number | undefined {
  return typeof raw === "number" && Number.isFinite(raw) && raw > 0 ? Math.trunc(raw) : undefined;
}

function sanitizeNonNegIntOpt(raw: unknown): number | undefined {
  return typeof raw === "number" && Number.isFinite(raw) && raw >= 0 ? Math.trunc(raw) : undefined;
}

function buildOptionalV4Extensions(
  parsed: Record<string, unknown>,
): Pick<SaveV4, "dailyTaskState" | "lastRevenueClaimMs" | "pendingShopCoins" | "dungeonProgress"> {
  const dailyTaskState = sanitizeDailyTaskState(parsed.dailyTaskState);
  const lastRevenueClaimMs = sanitizePositiveIntOpt(parsed.lastRevenueClaimMs);
  const pendingShopCoins = sanitizeNonNegIntOpt(parsed.pendingShopCoins);
  const dungeonProgress = sanitizeDungeonProgress(parsed.dungeonProgress);

  return {
    ...(dailyTaskState ? { dailyTaskState } : {}),
    ...(lastRevenueClaimMs !== undefined ? { lastRevenueClaimMs } : {}),
    ...(pendingShopCoins !== undefined ? { pendingShopCoins } : {}),
    ...(dungeonProgress ? { dungeonProgress } : {}),
  };
}

function sanitizeActiveSession(raw: unknown): SaveV4["activeSession"] {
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

function sanitizeSaveV4Object(parsed: Record<string, unknown>): SaveV4 {
  const base = createDefaultSaveV4();
  const unlocked = parseBoundedInt(parsed.unlockedLevelIndex, 0, MAX_CAMPAIGN_STAGES, 0);
  const completed = Array.isArray(parsed.completedLevelIds)
    ? parsed.completedLevelIds.filter((x): x is string => typeof x === "string")
    : base.completedLevelIds;
  const facilities = sanitizeFacilities(parsed.facilities);
  const derivedShopLv =
    1 + ALL_FACILITY_IDS.reduce((acc, id) => acc + (facilities[id].level - 1), 0);
  const ownedDecors = sanitizeDecorList(parsed.decorIds, true);
  const equippedRaw = sanitizeDecorList(parsed.equippedDecorIds, false).filter((d) =>
    ownedDecors.includes(d),
  );
  const sound = parseBoolOr(parsed.soundEnabled, true);

  return {
    schemaVersion: 4,
    coins: Math.trunc(parseNonNegNumber(parsed.coins, STARTER_COINS)),
    sugarGems: Math.trunc(parseNonNegNumber(parsed.sugarGems, STARTER_SUGAR_GEMS)),
    shopLevel: parseBoundedInt(parsed.shopLevel, 1, 999, Math.max(1, derivedShopLv)),
    facilities,
    unlockedItems: sanitizeUnlockedItems(parsed.unlockedItems),
    decorIds: ownedDecors,
    equippedDecorIds: equippedRaw,
    checkInDay: parseBoundedInt(parsed.checkInDay, 0, 7, 0),
    lastCheckInDate: parseStringOr(parsed.lastCheckInDate),
    taskClaimsByDate: sanitizeTaskClaims(parsed.taskClaimsByDate),
    ...buildOptionalV4Extensions(parsed),
    inventory: sanitizeInventoryV4(parsed.inventory),
    unlockedLevelIndex: unlocked,
    completedLevelIds: completed,
    bestStarsByLevel: sanitizeStarsRecord(parsed.bestStarsByLevel, completed),
    dailyBestStepsByDate: sanitizeDailyRecord(parsed.dailyBestStepsByDate),
    lastFreeFallbackDate: parseStringOr(parsed.lastFreeFallbackDate),
    freeFallbackUsedCount: Math.trunc(parseNonNegNumber(parsed.freeFallbackUsedCount, 0)),
    cumulativeActiveMs: parseNonNegNumber(parsed.cumulativeActiveMs, 0),
    tutorialCompleted: parseBoolOr(parsed.tutorialCompleted, unlocked >= 3),
    bgmEnabled: parseBoolOr(parsed.bgmEnabled, sound),
    soundEnabled: sound,
    vibrationEnabled: parseBoolOr(parsed.vibrationEnabled, true),
    reducedMotion: parseBoolOr(parsed.reducedMotion, false),
    activeSession: sanitizeActiveSession(parsed.activeSession),
  };
}

function unwrapRawEnvelopePayload(
  raw: string,
): { readonly seq: number; readonly obj: Record<string, unknown> } | null {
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
    if (computeChecksum(env.payloadJson) !== env.checksum) {
      return null;
    }
    const obj = JSON.parse(env.payloadJson) as unknown;
    if (typeof obj !== "object" || obj === null) return null;
    return { seq: env.seq, obj: obj as Record<string, unknown> };
  } catch {
    return null;
  }
}

export function parseEnvelope(raw: string): {
  readonly seq: number;
  readonly save: SaveV4;
} | null {
  const unwrapped = unwrapRawEnvelopePayload(raw);
  if (!unwrapped || unwrapped.obj.schemaVersion !== 4) {
    return null;
  }
  return { seq: unwrapped.seq, save: sanitizeSaveV4Object(unwrapped.obj) };
}

function buildMigratedFacilities(extraLevels: number): Record<FacilityId, FacilityProgress> {
  const next: Record<FacilityId, FacilityProgress> = {
    teabar: { level: 1, segmentsLit: 0 },
    bento: { level: 1, segmentsLit: 0 },
    water: { level: 1, segmentsLit: 0 },
    cooler: { level: 1, segmentsLit: 0 },
    dessert: { level: 1, segmentsLit: 0 },
    snack: { level: 1, segmentsLit: 0 },
  };
  for (let i = 0; i < extraLevels; i += 1) {
    const fid = ALL_FACILITY_IDS[i % ALL_FACILITY_IDS.length] ?? "teabar";
    next[fid] = { level: next[fid].level + 1, segmentsLit: 0 };
  }
  return next;
}

function convertLegacyV2RecordToSaveV4(obj: Record<string, unknown>): SaveV4 {
  const unlocked = parseBoundedInt(obj.unlockedLevelIndex, 0, MAX_CAMPAIGN_STAGES, 0);
  const tier = parseBoundedInt(obj.workstationTier, 1, 4, 1);
  const completed = Array.isArray(obj.completedLevelIds)
    ? obj.completedLevelIds.filter((x): x is string => typeof x === "string")
    : [];
  const oldCoins = Math.trunc(parseNonNegNumber(obj.coins, STARTER_COINS + unlocked * 55));
  const extraLevels = Math.min(18, Math.floor(unlocked / 4) + (tier - 1) * 2);
  const facilities = buildMigratedFacilities(extraLevels);

  return sanitizeSaveV4Object({
    ...obj,
    schemaVersion: 4,
    coins: Math.max(STARTER_COINS, oldCoins + (tier - 1) * 350),
    sugarGems: STARTER_SUGAR_GEMS + Math.max(unlocked, completed.length) * 6 + (tier - 1) * 15,
    shopLevel: 1 + extraLevels,
    facilities,
    activeSession: null,
  });
}

function parseLegacyV2Candidate(
  raw: string,
): { readonly seq: number; readonly save: SaveV4 } | null {
  const unwrapped = unwrapRawEnvelopePayload(raw);
  if (unwrapped && (unwrapped.obj.schemaVersion === 2 || unwrapped.obj.schemaVersion === 3)) {
    return { seq: unwrapped.seq, save: convertLegacyV2RecordToSaveV4(unwrapped.obj) };
  }
  if (!raw) return null;
  try {
    const direct = JSON.parse(raw) as Record<string, unknown>;
    if (direct.schemaVersion === 2 || direct.schemaVersion === 3) {
      return { seq: 1, save: convertLegacyV2RecordToSaveV4(direct) };
    }
    return null;
  } catch {
    return null;
  }
}

function parseLegacyV1Candidate(rawV1: string): SaveV4 | null {
  if (!rawV1) return null;
  try {
    const v1 = JSON.parse(rawV1) as Record<string, unknown>;
    if (typeof v1 !== "object" || v1 === null) return null;
    if (v1.seq !== undefined && v1.payloadJson !== undefined) return null;

    const oldHighest = parseBoundedInt(v1.highestUnlockedLevel, 1, MAX_CAMPAIGN_STAGES + 1, 1);
    const migratedIndex = Math.min(MAX_CAMPAIGN_STAGES, Math.max(0, oldHighest - 1));
    const extraLevels = Math.min(12, Math.floor(migratedIndex / 5));
    const sound = parseBoolOr(v1.soundEnabled, true);

    return sanitizeSaveV4Object({
      schemaVersion: 4,
      unlockedLevelIndex: migratedIndex,
      coins: STARTER_COINS + migratedIndex * 60,
      sugarGems: STARTER_SUGAR_GEMS + migratedIndex * 5,
      shopLevel: 1 + extraLevels,
      facilities: buildMigratedFacilities(extraLevels),
      tutorialCompleted: migratedIndex >= 3,
      lastFreeFallbackDate: parseStringOr(v1.lastFreeFallbackDate),
      freeFallbackUsedCount: parseNonNegNumber(v1.freeFallbackUsedCount, 0),
      cumulativeActiveMs: parseNonNegNumber(v1.cumulativeActiveMs, 0),
      bgmEnabled: sound,
      soundEnabled: sound,
      vibrationEnabled: parseBoolOr(v1.vibrationEnabled, true),
    });
  } catch {
    return null;
  }
}

export function migrateLegacyV2OrV1ToSaveV4(
  rawLegacyV2A = "",
  rawLegacyV2B = "",
  rawLegacyV1 = "",
): SaveV4 | null {
  const v2A = parseLegacyV2Candidate(rawLegacyV2A);
  const v2B = parseLegacyV2Candidate(rawLegacyV2B);
  if (v2A && v2B) {
    return v2A.seq >= v2B.seq ? v2A.save : v2B.save;
  }
  if (v2A) return v2A.save;
  if (v2B) return v2B.save;

  return parseLegacyV1Candidate(rawLegacyV1) ?? parseLegacyV1Candidate(rawLegacyV2A);
}

export const migrateLegacyToSaveV4 = migrateLegacyV2OrV1ToSaveV4;

export function resolveDualSlotLoad(
  rawV4A: string,
  rawV4B: string,
  rawLegacyV2A = "",
  rawLegacyV2B = "",
  rawLegacyV1 = "",
): { readonly seq: number; readonly save: SaveV4 } {
  const slotA = parseEnvelope(rawV4A);
  const slotB = parseEnvelope(rawV4B);

  if (slotA && slotB) {
    return slotA.seq >= slotB.seq ? slotA : slotB;
  }
  if (slotA) return slotA;
  if (slotB) return slotB;

  const migrated = migrateLegacyV2OrV1ToSaveV4(rawLegacyV2A, rawLegacyV2B, rawLegacyV1);
  if (migrated) {
    return { seq: 1, save: migrated };
  }
  return { seq: 0, save: createDefaultSaveV4() };
}
