import type { AudioCueConfig, PlayerSaveData } from "../../configs/types";

export interface RectBox {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
  readonly right: number;
  readonly bottom: number;
}

export interface WindowMetrics {
  readonly windowWidth: number;
  readonly windowHeight: number;
  readonly safeArea: RectBox;
  readonly capsuleRect: RectBox;
  readonly isDesktopWide: boolean;
}

export type RewardedAdResult =
  | { readonly granted: true, readonly source: "COMPLETED" | "NO_FILL_FREE_FALLBACK" }
  | { readonly granted: false, readonly reason: "USER_CLOSED_EARLY" | "QUOTA_EXHAUSTED" };

export type LogLevel = "debug" | "info" | "warn" | "error";

export interface IPlatformAdapter {
  loadPlayerSave(): PlayerSaveData;
  savePlayerSave(data: Readonly<PlayerSaveData>): boolean;
  getWindowMetrics(): WindowMetrics;
  vibrateTap(nowMs: number): boolean;
  playAudioCue(cueId: AudioCueConfig["cueId"], pitchScale?: number): void;
  requestRewardedAd(todayIsoDate: string): Promise<RewardedAdResult>;
  preloadAssetBundle(bundleName: "main-boot" | "theme-act2" | "audio-dialect"): Promise<boolean>;
  log(level: LogLevel, event: string, payload?: Readonly<Record<string, number | string | boolean | null>>): void;
}

export const CURRENT_SAVE_SCHEMA_VERSION = 1;

export function createDefaultSaveData(): PlayerSaveData {
  return {
    schemaVersion: CURRENT_SAVE_SCHEMA_VERSION,
    highestUnlockedLevel: 1,
    clearedTripletsByItem: {
      coffee_cup: 0,
      sticky_note: 0,
      keycap: 0,
      paperclip: 0,
      wireless_mouse: 0,
      stapler: 0,
      usb_drive: 0,
      earbuds: 0,
      energy_drink: 0,
      binder_clip: 0,
      desk_cactus: 0,
      rubber_duck: 0
    },
    lastFreeFallbackDate: "",
    freeFallbackUsedCount: 0,
    cumulativeActiveMs: 0,
    soundEnabled: true,
    vibrationEnabled: true
  };
}
