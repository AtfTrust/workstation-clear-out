import type { AudioCueId, BgmMood, SaveV2 } from "../../configs/types";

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
  readonly pixelRatio: number;
  readonly safeArea: RectBox;
  readonly capsuleRect: RectBox;
  readonly isDesktopWide: boolean;
}

export type RewardedAdResult =
  | {
      readonly granted: true;
      readonly source: "COMPLETED" | "NO_FILL_FREE_FALLBACK";
    }
  | {
      readonly granted: false;
      readonly reason: "USER_CLOSED_EARLY" | "QUOTA_EXHAUSTED";
    };

export type LogLevel = "debug" | "info" | "warn" | "error";

export interface IPlatformAdapter {
  loadSave(): SaveV2;
  writeSave(save: Readonly<SaveV2>): boolean;
  getWindowMetrics(): WindowMetrics;
  prefersReducedMotion(): boolean;
  vibrateLight(nowMs: number): boolean;
  unlockAudio(): void;
  pumpBgm(ducked: boolean, mood?: BgmMood): void;
  playCue(cueId: AudioCueId, comboStep?: number): void;
  requestRewardedAd(todayIsoDate: string): Promise<RewardedAdResult>;
  shareProgress(title: string): void;
  reportEvent(
    eventName: string,
    payload?: Readonly<Record<string, number | string | boolean | null>>,
  ): void;
  log(
    level: LogLevel,
    event: string,
    payload?: Readonly<Record<string, number | string | boolean | null>>,
  ): void;
}
