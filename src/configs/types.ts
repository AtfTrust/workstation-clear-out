export type ItemSuiteId = "tea_break" | "paperwork" | "digital_gear" | "cozy_slack";

export type ItemId =
  | "coffee_cup"
  | "rubber_duck"
  | "red_stamp"
  | "desk_cactus"
  | "earbuds"
  | "sticky_note"
  | "wireless_mouse"
  | "stapler"
  | "tape_roll"
  | "soda_can"
  | "clip_tin"
  | "lucky_cat"
  | "boba_tea"
  | "egg_tart"
  | "thermos_mug"
  | "mint_candy"
  | "urgent_contract"
  | "id_badge"
  | "usb_drive"
  | "power_bank"
  | "calculator"
  | "eye_mask"
  | "hand_cream"
  | "cat_cushion";

export const ALL_ITEM_IDS: readonly ItemId[] = [
  "coffee_cup",
  "rubber_duck",
  "red_stamp",
  "desk_cactus",
  "earbuds",
  "sticky_note",
  "wireless_mouse",
  "stapler",
  "tape_roll",
  "soda_can",
  "clip_tin",
  "lucky_cat",
  "boba_tea",
  "egg_tart",
  "thermos_mug",
  "mint_candy",
  "urgent_contract",
  "id_badge",
  "usb_drive",
  "power_bank",
  "calculator",
  "eye_mask",
  "hand_cream",
  "cat_cushion",
];

export const ITEM_SUITE_MAP: Readonly<Record<ItemId, ItemSuiteId>> = {
  coffee_cup: "tea_break",
  soda_can: "tea_break",
  boba_tea: "tea_break",
  egg_tart: "tea_break",
  thermos_mug: "tea_break",
  mint_candy: "tea_break",
  red_stamp: "paperwork",
  sticky_note: "paperwork",
  stapler: "paperwork",
  tape_roll: "paperwork",
  clip_tin: "paperwork",
  urgent_contract: "paperwork",
  earbuds: "digital_gear",
  wireless_mouse: "digital_gear",
  id_badge: "digital_gear",
  usb_drive: "digital_gear",
  power_bank: "digital_gear",
  calculator: "digital_gear",
  rubber_duck: "cozy_slack",
  desk_cactus: "cozy_slack",
  lucky_cat: "cozy_slack",
  eye_mask: "cozy_slack",
  hand_cream: "cozy_slack",
  cat_cushion: "cozy_slack",
};

export type PropKind = "undo" | "shuffle" | "magnet" | "expand";

export interface PropInventory {
  readonly undo: number;
  readonly shuffle: number;
  readonly magnet: number;
  readonly expand: number;
}

export const PROP_PRICES: Readonly<Record<PropKind, number>> = {
  undo: 120,
  shuffle: 160,
  magnet: 260,
  expand: 300,
};

export type WorkstationTier = 1 | 2 | 3 | 4;

export type CatPoseId = "paw" | "sleeping" | "curious" | "happy";

export type ObstacleKind = "monitor" | "coaster" | "sleeping_cat";

export type ChapterId = 0 | 1 | 2 | 3 | 4 | 5;

export type TutorialMode = "first_match" | "blocker_lesson" | "tray_pressure" | "undo_intro";

export interface DifficultyBand {
  readonly minBotWinRate: number;
  readonly maxBotWinRate: number;
}

export interface AsciiWaveConfig {
  readonly layers: readonly (readonly string[])[];
  readonly legend: Readonly<Record<string, ItemId>>;
}

export interface AsciiLevelConfig {
  readonly id: string;
  readonly index: number;
  readonly chapter: ChapterId;
  readonly stageNumber: number;
  readonly title: string;
  readonly adProtected: boolean;
  readonly isBoss?: boolean;
  readonly parTimeSec?: number;
  readonly shapeTag?: string;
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
  readonly hx: number;
  readonly hy: number;
  readonly layer: number;
  readonly stickyCovered: boolean;
  readonly folderDepth?: number;
  readonly folderTotal?: number;
  readonly urgentSteps?: number | null;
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
  | "cat_pat"
  | "cat_purr"
  | "box_warn"
  | "shuffle_cards"
  | "hint_sparkle"
  | "undo_pop"
  | "clock_tick"
  | "clock_out"
  | "coin_chime"
  | "urgent_stamp"
  | "heartbeat_warn"
  | "combo_cheer"
  | "boss_wave";

export type BgmMood = "calm" | "rush" | "boss";

export interface TrinketConfig {
  readonly id: ItemId;
  readonly suite: ItemSuiteId;
  readonly name: string;
  readonly note: string;
  readonly atlasIndex: number;
  readonly accentHex: string;
  readonly foleyCue: "land_ceramic" | "land_soft" | "land_click" | "land_tin";
  readonly defaultPos: {
    readonly xRatio: number;
    readonly yRatio: number;
  };
}

export interface CopyCatalog {
  readonly gameTitle: string;
  readonly startWork: string;
  readonly stageSelect: string;
  readonly upgradeDesk: string;
  readonly dailyDesk: string;
  readonly nextStage: string;
  readonly stageClearTitle: string;
  readonly clockOutTitle: string;
  readonly pickTrinketPrompt: string;
  readonly boxFullTitle: string;
  readonly rewindThree: string;
  readonly restartNow: string;
  readonly undoLabel: string;
  readonly shuffleLabel: string;
  readonly magnetLabel: string;
  readonly expandLabel: string;
  readonly hintLabel: string;
  readonly trayFullLessonHint: string;
  readonly pauseTitle: string;
  readonly resumeWork: string;
  readonly howToPlay: string;
  readonly backToDesk: string;
  readonly bgmToggle: string;
  readonly soundToggle: string;
  readonly vibrationToggle: string;
  readonly reducedMotionToggle: string;
  readonly stateOn: string;
  readonly stateOff: string;
  readonly cheatCard1: string;
  readonly cheatCard2: string;
  readonly cheatCard3: string;
  readonly cheatDone: string;
  readonly dailyStepsLabel: string;
  readonly dailyOptimalLabel: string;
  readonly allDoneBanner: string;
  readonly shareTemplate: string;
  readonly adFallbackExhausted: string;
}

export interface PlacedTrinket {
  readonly id: ItemId;
  readonly xRatio: number;
  readonly yRatio: number;
}

export interface ActiveSessionRecord {
  readonly levelId: string;
  readonly dailyDate: string | null;
  readonly actionLog: readonly string[];
}

export interface SaveV2 {
  readonly schemaVersion: 2;
  readonly unlockedLevelIndex: number;
  readonly completedLevelIds: readonly string[];
  readonly bestStarsByLevel: Readonly<Record<string, 1 | 2 | 3>>;
  readonly coins: number;
  readonly inventory: PropInventory;
  readonly workstationTier: WorkstationTier;
  readonly tutorialCompleted: boolean;
  readonly placedTrinkets: readonly PlacedTrinket[];
  readonly pendingTrinketChoices: readonly ItemId[];
  readonly dailyBestStepsByDate: Readonly<Record<string, number>>;
  readonly lastFreeFallbackDate: string;
  readonly freeFallbackUsedCount: number;
  readonly cumulativeActiveMs: number;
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
  readonly threeMinActiveReached: boolean;
  readonly firstCrisisProgressRatio: number | null;
  readonly rewardedAdStatus: "NONE" | "COMPLETED" | "NO_FILL_FREE_FALLBACK" | "CANCELLED";
}
