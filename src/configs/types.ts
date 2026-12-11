export type TeashopCategoryId = "drink" | "bento" | "dessert" | "snack";

export type FilterCategoryId = "all" | TeashopCategoryId;

export const ALL_TEASHOP_CATEGORIES: readonly TeashopCategoryId[] = [
  "drink",
  "bento",
  "dessert",
  "snack",
];

export type CoreItemId =
  | "cloud_milktea"
  | "warm_bento"
  | "gulu_water"
  | "star_cake"
  | "crisp_snack"
  | "duck_badge";

export type ExpandedItemId =
  | "pearl_latte"
  | "lemon_tea"
  | "mint_soda"
  | "rice_ball"
  | "egg_sandwich"
  | "curry_box"
  | "milk_pudding"
  | "cream_puff"
  | "honey_waffle"
  | "cheese_cookie"
  | "seaweed_roll"
  | "sugar_cube";

export type ItemId = CoreItemId | ExpandedItemId;

export const CORE_ITEM_IDS: readonly CoreItemId[] = [
  "cloud_milktea",
  "warm_bento",
  "gulu_water",
  "star_cake",
  "crisp_snack",
  "duck_badge",
];

export const EXPANDED_ITEM_IDS: readonly ExpandedItemId[] = [
  "pearl_latte",
  "lemon_tea",
  "mint_soda",
  "rice_ball",
  "egg_sandwich",
  "curry_box",
  "milk_pudding",
  "cream_puff",
  "honey_waffle",
  "cheese_cookie",
  "seaweed_roll",
  "sugar_cube",
];

export const ALL_ITEM_IDS: readonly ItemId[] = [...CORE_ITEM_IDS, ...EXPANDED_ITEM_IDS];

export const ITEM_CATEGORY_MAP: Readonly<Record<ItemId, TeashopCategoryId>> = {
  cloud_milktea: "drink",
  gulu_water: "drink",
  pearl_latte: "drink",
  lemon_tea: "drink",
  mint_soda: "drink",
  warm_bento: "bento",
  rice_ball: "bento",
  egg_sandwich: "bento",
  curry_box: "bento",
  star_cake: "dessert",
  milk_pudding: "dessert",
  cream_puff: "dessert",
  honey_waffle: "dessert",
  crisp_snack: "snack",
  duck_badge: "snack",
  cheese_cookie: "snack",
  seaweed_roll: "snack",
  sugar_cube: "snack",
};

export type FacilityId = "teabar" | "bento" | "water" | "cooler" | "dessert" | "snack";

export const ALL_FACILITY_IDS: readonly FacilityId[] = [
  "teabar",
  "bento",
  "water",
  "cooler",
  "dessert",
  "snack",
];

export type SegmentCount = 0 | 1 | 2 | 3 | 4 | 5;

export type FacilitySpriteId =
  | "facility_teabar"
  | "facility_bento"
  | "facility_water"
  | "facility_cooler"
  | "facility_dessert"
  | "facility_snack";

export interface FacilityPreviewState {
  readonly level: number;
  readonly segmentsLit: 0 | 1 | 2 | 3 | 4;
}

export interface FacilityConfig {
  readonly id: FacilityId;
  readonly name: string;
  readonly shortTag: string;
  readonly category: TeashopCategoryId;
  readonly spriteId: FacilitySpriteId;
  readonly segmentCosts: readonly [number, number, number, number, number];
  readonly levelCostStep: number;
  readonly maxLevel: number;
  readonly unlockItemId: ItemId;
  readonly milestoneItemIds: readonly ItemId[];
  readonly sugarGemReward: number;
  readonly coinBonusPerStage: number;
  readonly defaultPreviewState: FacilityPreviewState;
}

export interface FacilityProgress {
  readonly level: number;
  readonly segmentsLit: SegmentCount;
}

export type ItemLandingCueId =
  | "land_ceramic"
  | "land_soft"
  | "land_click"
  | "land_tin"
  | "tea_bubble";

export interface TeashopItemConfig {
  readonly id: ItemId;
  readonly name: string;
  readonly tagLine: string;
  readonly category: TeashopCategoryId;
  readonly facilityId: FacilityId;
  readonly unlockByDefault: boolean;
  readonly accentHex: string;
  readonly foleyCue: ItemLandingCueId;
  readonly priceCoins: number;
}

export type DecorId = "mint_awning" | "daisy_planter" | "honey_lamp" | "pond_float";

export const ALL_DECOR_IDS: readonly DecorId[] = [
  "mint_awning",
  "daisy_planter",
  "honey_lamp",
  "pond_float",
];

export interface ShopDecorConfig {
  readonly id: DecorId;
  readonly name: string;
  readonly tagLine: string;
  readonly costCoins: number;
  readonly costSugarGems: number;
  readonly unlockedByDefault: boolean;
  readonly accentHex: string;
}

export interface FacilitiesCatalog {
  readonly facilities: readonly FacilityConfig[];
  readonly items: readonly TeashopItemConfig[];
  readonly decors: readonly ShopDecorConfig[];
}

export type PropKind = "undo" | "shuffle" | "moveOut" | "expandSlot" | "eliminatePair";

export const ALL_PROP_KINDS: readonly PropKind[] = [
  "undo",
  "shuffle",
  "moveOut",
  "expandSlot",
  "eliminatePair",
];

export interface PropInventory {
  readonly undo: number;
  readonly shuffle: number;
  readonly moveOut: number;
  readonly expandSlot: number;
  readonly eliminatePair: number;
}

export const PROP_STAGE_LIMITS: Readonly<Record<PropKind, number | null>> = {
  undo: null,
  shuffle: null,
  moveOut: 1,
  expandSlot: 1,
  eliminatePair: null,
};

export const PROP_PRICES: Readonly<Record<PropKind, number>> = {
  undo: 120,
  shuffle: 160,
  moveOut: 220,
  expandSlot: 260,
  eliminatePair: 240,
};

export const PROP_SUGAR_GEM_PRICES: Readonly<Record<PropKind, number>> = {
  undo: 12,
  shuffle: 15,
  moveOut: 20,
  expandSlot: 24,
  eliminatePair: 22,
};

export type DungeonMissionId =
  | "fresh_rush"
  | "blind_box"
  | "peak_pressure"
  | "party_platter"
  | "barista_ace";

export const ALL_DUNGEON_MISSION_IDS: readonly DungeonMissionId[] = [
  "fresh_rush",
  "blind_box",
  "peak_pressure",
  "party_platter",
  "barista_ace",
];

export interface DungeonProgressRecord {
  readonly cycle: number;
  readonly claimedMissions: readonly DungeonMissionId[];
}

export interface OfflineEarningsSnapshot {
  readonly anchorMs: number;
  readonly snapshotUntilMs: number;
  readonly elapsedMinutes: number;
  readonly effectiveMinutes: number;
  readonly capped: boolean;
  readonly coinsPerMinute: number;
  readonly baseCoins: number;
  readonly doubleAdCoins: number;
}

export type ObstacleKind = "tray_rack" | "coaster" | "napping_duck";

export type ShapeMaskId =
  | "standard_pyramid"
  | "teacup"
  | "bento_grid"
  | "twin_counters"
  | "courtyard"
  | "duck_face";

export const ALL_SHAPE_MASK_IDS: readonly ShapeMaskId[] = [
  "standard_pyramid",
  "teacup",
  "bento_grid",
  "twin_counters",
  "courtyard",
  "duck_face",
];

export type ChapterId = 0 | 1 | 2 | 3 | 4 | 5;

export type TutorialMode = "first_match" | "blocker_lesson" | "tray_pressure" | "undo_intro";

export type TileZone = "board" | "stack" | "hold";

export type StackSide = "left" | "right";

export type TrayFlightState = "flying" | "landed";

export interface DifficultyBand {
  readonly minBotWinRate: number;
  readonly maxBotWinRate: number;
}

export interface AsciiSideStacksConfig {
  readonly left: readonly string[];
  readonly right: readonly string[];
}

export type SideStackTokens = AsciiSideStacksConfig;

export interface AsciiWaveConfig {
  readonly layers: readonly (readonly string[])[];
  readonly legend: Readonly<Record<string, ItemId>>;
  readonly sideStackCount?: number;
  readonly sideStacks?: AsciiSideStacksConfig;
}

export interface AsciiLevelConfig {
  readonly id: string;
  readonly index: number;
  readonly chapter: ChapterId;
  readonly stageNumber: number;
  readonly title: string;
  readonly adProtected: boolean;
  readonly isBoss?: boolean;
  readonly shapeTag?: ShapeMaskId;
  readonly sideStackCount?: number;
  readonly sideStacks?: AsciiSideStacksConfig;
  readonly tutorialMode?: TutorialMode;
  readonly cols: number;
  readonly rows: number;
  readonly layers: readonly (readonly string[])[];
  readonly legend: Readonly<Record<string, ItemId>>;
  readonly extraWaves?: readonly AsciiWaveConfig[];
  readonly difficultyBand: DifficultyBand;
}

export interface DeskItem {
  readonly id: string;
  readonly itemType: ItemId;
  readonly zone: TileZone;
  readonly x: number;
  readonly y: number;
  readonly zIndex: number;
  readonly hx: number;
  readonly hy: number;
  readonly layer: number;
  readonly stickyCovered: boolean;
  readonly stackSide?: StackSide;
  readonly stackIndex?: number;
  readonly holdSlotIndex?: number;
  readonly folderDepth?: number;
  readonly folderTotal?: number;
  readonly jitterAngleDeg: number;
  readonly jitterX: number;
  readonly jitterY: number;
}

export interface DeskObstacle {
  readonly id: string;
  readonly kind: ObstacleKind;
  readonly hx: number;
  readonly hy: number;
  readonly layer: number;
  readonly remainingZzz: number;
  readonly x: number;
  readonly y: number;
  readonly zIndex: number;
}

export interface DeskState {
  readonly cols: number;
  readonly rows: number;
  readonly maxLayer: number;
  readonly items: readonly DeskItem[];
  readonly obstacles: readonly DeskObstacle[];
}

export type AudioCueId =
  | "tap_float"
  | "blocked_wood"
  | "slide_cloth"
  | "land_ceramic"
  | "land_soft"
  | "land_click"
  | "land_tin"
  | "match_drawer"
  | "sticky_peel"
  | "box_warn"
  | "shuffle_cards"
  | "hint_sparkle"
  | "undo_pop"
  | "move_out_pop"
  | "coin_chime"
  | "sugar_chime"
  | "duck_quack"
  | "tea_bubble"
  | "unlock_fanfare"
  | "stage_clear"
  | "heartbeat_warn"
  | "combo_cheer"
  | "boss_wave";

export const ALL_AUDIO_CUE_IDS: readonly AudioCueId[] = [
  "tap_float",
  "blocked_wood",
  "slide_cloth",
  "land_ceramic",
  "land_soft",
  "land_click",
  "land_tin",
  "match_drawer",
  "sticky_peel",
  "box_warn",
  "shuffle_cards",
  "hint_sparkle",
  "undo_pop",
  "move_out_pop",
  "coin_chime",
  "sugar_chime",
  "duck_quack",
  "tea_bubble",
  "unlock_fanfare",
  "stage_clear",
  "heartbeat_warn",
  "combo_cheer",
  "boss_wave",
];

export type AudioTimbreId = "wood" | "soft" | "ceramic" | "click" | "tin" | "chime" | "bubble";

export interface AudioCueConfig {
  readonly cueId: AudioCueId;
  readonly baseFreqHz: number;
  readonly durationMs: number;
  readonly timbre: AudioTimbreId;
}

export type BgmMood = "shop" | "calm" | "rush" | "boss";

export type CozyViewId = "shop" | "upgrade" | "match3" | "unlock";

export interface ViewportSize {
  readonly width: number;
  readonly height: number;
}

export interface LayoutRect {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
  readonly right: number;
  readonly bottom: number;
}

export interface FontMetricsTable {
  readonly fontFamily?: string;
  readonly unitsPerEm: number;
  readonly ascender: number;
  readonly descender: number;
  readonly defaultAdvanceWidth?: number;
  readonly advanceWidths: Readonly<Record<string, number>>;
}

export type CozyAtlasId = "tiles" | "ui";

export type TileExtraSpriteId = "cream_lid" | "napping_duck";

export type UiSpriteId =
  | FacilitySpriteId
  | "unlock_ribbon_milktea"
  | "mascot_peek_duck"
  | "avatar_duck"
  | "open_chalk";

export type CozySpriteId = ItemId | TileExtraSpriteId | UiSpriteId;

export const ALL_TILE_EXTRA_SPRITE_IDS: readonly TileExtraSpriteId[] = [
  "cream_lid",
  "napping_duck",
];

export const ALL_UI_SPRITE_IDS: readonly UiSpriteId[] = [
  "facility_teabar",
  "facility_bento",
  "facility_water",
  "facility_cooler",
  "facility_dessert",
  "facility_snack",
  "unlock_ribbon_milktea",
  "mascot_peek_duck",
  "avatar_duck",
  "open_chalk",
];

export const ALL_COZY_SPRITE_IDS: readonly CozySpriteId[] = [
  ...ALL_ITEM_IDS,
  ...ALL_TILE_EXTRA_SPRITE_IDS,
  ...ALL_UI_SPRITE_IDS,
];

export type AtlasFrameKind = "sticker" | "chalk" | "avatar_crop";

export interface AtlasFrameRect {
  readonly atlas: CozyAtlasId;
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
  readonly kind?: AtlasFrameKind;
  readonly probes?: readonly (readonly [number, number])[];
}

export interface AtlasSheetMeta {
  readonly file: string;
  readonly width: number;
  readonly height: number;
}

export interface CozyAtlasManifest {
  readonly version: 4;
  readonly backgroundShop2x: AtlasSheetMeta;
  readonly sheets: Readonly<Record<CozyAtlasId, AtlasSheetMeta>>;
  readonly frames: Readonly<Record<CozySpriteId, AtlasFrameRect>>;
}

export interface CopyCatalog {
  readonly gameTitle: string;
  readonly openSign: string;
  readonly shelfCooler: string;
  readonly shelfTeabar: string;
  readonly shelfWater: string;
  readonly shelfBento: string;
  readonly shelfDessert: string;
  readonly shelfSnack: string;
  readonly entryCheckIn: string;
  readonly entryTask: string;
  readonly dockDecor: string;
  readonly dockUpgrade: string;
  readonly dockShelf: string;
  readonly playCta: string;
  readonly tabDecor: string;
  readonly tabUpgrade: string;
  readonly filterAll: string;
  readonly filterDrink: string;
  readonly filterBento: string;
  readonly filterDessert: string;
  readonly filterSnack: string;
  readonly upgradeAction: string;
  readonly maxLevelLabel: string;
  readonly decorEquip: string;
  readonly decorEquipped: string;
  readonly decorUnlock: string;
  readonly undoLabel: string;
  readonly shuffleLabel: string;
  readonly moveOutLabel: string;
  readonly unlockTitle: string;
  readonly unlockAccept: string;
  readonly checkInTitle: string;
  readonly checkInClaim: string;
  readonly checkInDone: string;
  readonly taskTitle: string;
  readonly taskClaim: string;
  readonly taskDone: string;
  readonly taskGo: string;
  readonly shelfModalTitle: string;
  readonly itemUnlocked: string;
  readonly itemLocked: string;
  readonly stageSelectTitle: string;
  readonly dailySpecial: string;
  readonly startStage: string;
  readonly pauseTitle: string;
  readonly resumeGame: string;
  readonly backToShop: string;
  readonly bgmToggle: string;
  readonly soundToggle: string;
  readonly vibrationToggle: string;
  readonly reducedMotionToggle: string;
  readonly stateOn: string;
  readonly stateOff: string;
  readonly boxFullTitle: string;
  readonly rescueMoveOut: string;
  readonly restartStage: string;
  readonly freeRescue: string;
  readonly adQuotaEmpty: string;
  readonly stageClearTitle: string;
  readonly nextStage: string;
  readonly perfectClear: string;
  readonly dailyStepsLabel: string;
  readonly dailyGoalLabel: string;
  readonly tutorialTap: string;
  readonly tutorialUncover: string;
  readonly tutorialMatch: string;
  readonly tutorialTrayWarn: string;
  readonly shareTitle: string;
}

export interface ActiveSessionRecord {
  readonly levelId: string;
  readonly dailyDate: string | null;
  readonly actionLog: readonly string[];
}

export type DailyTaskId = "clear_1_stage" | "upgrade_2_segs" | "match_30_trios";

export interface DailyTaskStateRecord {
  readonly date: string;
  readonly stagesCleared: number;
  readonly segmentsUpgraded: number;
  readonly triosMatched: number;
}

export interface SaveV4 {
  readonly schemaVersion: 4;
  readonly coins: number;
  readonly sugarGems: number;
  readonly shopLevel: number;
  readonly facilities: Readonly<Record<FacilityId, FacilityProgress>>;
  readonly unlockedItems: readonly ItemId[];
  readonly decorIds: readonly DecorId[];
  readonly equippedDecorIds: readonly DecorId[];
  readonly checkInDay: number;
  readonly lastCheckInDate: string;
  readonly taskClaimsByDate: Readonly<Record<string, readonly string[]>>;
  readonly dailyTaskState?: DailyTaskStateRecord;
  readonly lastRevenueClaimMs?: number;
  readonly pendingShopCoins?: number;
  readonly dungeonProgress?: DungeonProgressRecord;
  readonly inventory: PropInventory;
  readonly unlockedLevelIndex: number;
  readonly completedLevelIds: readonly string[];
  readonly bestStarsByLevel: Readonly<Record<string, 1 | 2 | 3>>;
  readonly dailyBestStepsByDate: Readonly<Record<string, number>>;
  readonly lastFreeFallbackDate: string;
  readonly freeFallbackUsedCount: number;
  readonly cumulativeActiveMs: number;
  readonly tutorialCompleted: boolean;
  readonly bgmEnabled: boolean;
  readonly soundEnabled: boolean;
  readonly vibrationEnabled: boolean;
  readonly reducedMotion: boolean;
  readonly activeSession: ActiveSessionRecord | null;
}

export interface SessionTelemetrySnapshot {
  readonly levelId: string;
  readonly elapsedMs: number;
  readonly stepCount: number;
  readonly maxSlotOccupancy: number;
  readonly reviveCount: number;
  readonly threeMinActiveReached: boolean;
  readonly firstCrisisProgressRatio: number | null;
  readonly rewardedAdStatus: "NONE" | "COMPLETED" | "NO_FILL_FREE_FALLBACK" | "CANCELLED";
}
