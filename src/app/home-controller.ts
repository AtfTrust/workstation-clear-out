import type { ChapterId, ItemId, SaveV2, TrinketConfig } from "../configs/types";
import { WORKSTATION_TIERS, movePlacedTrinket, upgradeWorkstationInSave } from "../core/meta";
import type { IPlatformAdapter } from "../infra/interfaces/platform-adapter";
import type { StageLayout } from "../render/layout";

export class HomeController {
  public selectedStageIdx: number;
  public stageMapChapter: ChapterId;
  public draggingTrinketId: ItemId | null = null;
  public trinketDragMoved = false;
  public selectedTrinketId: ItemId | null = null;
  public catPettedUntilMs = 0;

  public constructor(totalLevels: number, unlockedLevelIndex: number) {
    this.selectedStageIdx = Math.min(Math.max(0, totalLevels - 1), unlockedLevelIndex);
    this.stageMapChapter = (Math.floor(this.selectedStageIdx / 16) + 1) as ChapterId;
  }

  public syncStageAndChapter(stageIdx: number, totalLevels: number): void {
    const clamped = Math.max(0, Math.min(totalLevels - 1, stageIdx));
    this.selectedStageIdx = clamped;
    this.stageMapChapter = (Math.floor(clamped / 16) + 1) as ChapterId;
  }

  public stepSelectedStage(
    delta: -1 | 1,
    totalLevels: number,
    unlockedLevelIndex: number,
    platform: IPlatformAdapter,
  ): boolean {
    const maxAllowed = Math.min(totalLevels - 1, unlockedLevelIndex);
    const next = this.selectedStageIdx + delta;
    if (next < 0 || next > maxAllowed) return false;
    this.selectedStageIdx = next;
    this.stageMapChapter = (Math.floor(next / 16) + 1) as ChapterId;
    platform.playCue("tap_float");
    return true;
  }

  public selectMapChapter(ch: number, platform: IPlatformAdapter): void {
    if (ch >= 1 && ch <= 5) {
      this.stageMapChapter = ch as ChapterId;
      platform.playCue("tap_float");
    }
  }

  public beginTrinketDrag(id: ItemId): void {
    this.draggingTrinketId = id;
    this.trinketDragMoved = false;
  }

  public moveTrinketDrag(
    save: SaveV2,
    layout: StageLayout,
    pressStart: { readonly x: number; readonly y: number },
    x: number,
    y: number,
  ): SaveV2 {
    if (!this.draggingTrinketId) return save;
    const dist = Math.hypot(x - pressStart.x, y - pressStart.y);
    if (dist <= 6) return save;
    this.trinketDragMoved = true;
    const xRatio = (x - layout.stageLeft) / Math.max(1, layout.stageW);
    const yRatio = y / Math.max(1, layout.winH);
    return movePlacedTrinket(save, this.draggingTrinketId, xRatio, yRatio);
  }

  public finishTrinketPointerUp(
    save: SaveV2,
    trinkets: readonly TrinketConfig[],
    platform: IPlatformAdapter,
  ): void {
    const id = this.draggingTrinketId;
    this.draggingTrinketId = null;
    if (!id) return;
    if (this.trinketDragMoved) {
      platform.writeSave(save);
      return;
    }
    this.selectedTrinketId = this.selectedTrinketId === id ? null : id;
    const meta = trinkets.find((t) => t.id === id);
    platform.playCue(meta?.foleyCue ?? "tap_float");
  }

  public cancelDrag(): void {
    this.draggingTrinketId = null;
    this.trinketDragMoved = false;
  }

  public tryUpgradeWorkstation(
    save: SaveV2,
    platform: IPlatformAdapter,
    nowMs: number,
  ): { readonly nextSave: SaveV2; readonly toast: string } {
    const res = upgradeWorkstationInSave(save);
    if (!res.ok) {
      platform.vibrateLight(nowMs);
      platform.playCue("blocked_wood");
      const msg =
        save.workstationTier >= 4
          ? "已升至最高级总监台！"
          : `薪水不足，升至${WORKSTATION_TIERS[res.nextTier].title}需 ¥${res.cost}`;
      return { nextSave: save, toast: msg };
    }
    platform.playCue("coin_chime");
    platform.playCue("combo_cheer");
    platform.writeSave(res.nextSave);
    return {
      nextSave: res.nextSave,
      toast: `升级${WORKSTATION_TIERS[res.nextTier].title}！赠道具补给`,
    };
  }
}
