export type SlideDirection = "UP" | "DOWN" | "LEFT" | "RIGHT";

export type ItemCategoryId =
  | "coffee_cup"
  | "sticky_note"
  | "keycap"
  | "paperclip"
  | "wireless_mouse"
  | "stapler"
  | "usb_drive"
  | "earbuds"
  | "energy_drink"
  | "binder_clip"
  | "desk_cactus"
  | "rubber_duck";

export type ActThemeId = "act1_morning" | "act2_overtime" | "act3_friday";

export interface WaveScheduleSpec {
  readonly startRatio: number;
  readonly endRatio: number;
  readonly windowTriplets: number;
  readonly interleaveDepth: number;
}

export interface LevelSlotBlueprint {
  readonly slotId: string;
  readonly layer: number;
  readonly col: number;
  readonly row: number;
  readonly widthUnits: number;
  readonly heightUnits: number;
  readonly preferredDirection: SlideDirection;
}

export interface LevelConfig {
  readonly levelId: number;
  readonly title: string;
  readonly themeId: ActThemeId;
  readonly bundleName: "main-boot" | "theme-act2" | "audio-dialect";
  readonly baseSeed: number;
  readonly targetDurationSec: number;
  readonly adProtected: boolean;
  readonly zeroTextFingerGuideTaps: number;
  readonly itemPool: readonly ItemCategoryId[];
  readonly waves: readonly WaveScheduleSpec[];
  readonly slots: readonly LevelSlotBlueprint[];
}

export interface CompendiumEntryConfig {
  readonly itemId: ItemCategoryId;
  readonly name: string;
  readonly subtitle: string;
  readonly iconGlyph: string;
  readonly accentHex: string;
  readonly themeId: ActThemeId;
  readonly unlockTripletsRequired: number;
  readonly flavorQuote: string;
}

export interface AudioCueConfig {
  readonly cueId:
    | "tap_preview"
    | "slide_whoosh"
    | "blocked_thud"
    | "tray_land"
    | "match_clear"
    | "crisis_warn"
    | "level_win";
  readonly bundleName: "main-boot" | "audio-dialect";
  readonly baseFreqHz: number;
  readonly durationMs: number;
  readonly maxBytesBudget: number;
}

export interface PlayerSaveData {
  readonly schemaVersion: number;
  readonly highestUnlockedLevel: number;
  readonly clearedTripletsByItem: Readonly<Record<ItemCategoryId, number>>;
  readonly lastFreeFallbackDate: string;
  readonly freeFallbackUsedCount: number;
  readonly cumulativeActiveMs: number;
  readonly soundEnabled: boolean;
  readonly vibrationEnabled: boolean;
}

export interface SessionTelemetrySnapshot {
  readonly levelId: number;
  readonly elapsedMs: number;
  readonly threeMinActiveReached: boolean;
  readonly firstCrisisProgressRatio: number | null;
  readonly rewardedAdStatus: "NONE" | "COMPLETED" | "NO_FILL_FREE_FALLBACK" | "CANCELLED";
}
