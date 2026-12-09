import type { DeskItem } from "../configs/types";
import type { SessionState } from "../core/session-reducer";
import { type StageLayout, getGridCellCenter } from "../render/layout";
import type { CatPawActorState } from "../render/tray-and-cat-painter";

export class TutorialDirector {
  private levelStartMs = 0;
  private lastPlayerActionMs = 0;
  private firstCupAutoSwatted = false;
  private pointedBlockerId: string | null = null;
  private pointBlockerUntilMs = 0;
  private undoFlutterUntilMs = 0;
  private undoIntroShown = false;

  public resetForLevel(nowMs: number): void {
    this.levelStartMs = nowMs;
    this.lastPlayerActionMs = nowMs;
    this.firstCupAutoSwatted = false;
    this.pointedBlockerId = null;
    this.pointBlockerUntilMs = 0;
    this.undoFlutterUntilMs = 0;
    this.undoIntroShown = false;
  }

  public notifyPlayerTap(nowMs: number): void {
    this.lastPlayerActionMs = nowMs;
    this.pointedBlockerId = null;
  }

  public notifyBlockedTap(
    session: SessionState,
    blockerItemId: string | null,
    nowMs: number,
  ): void {
    this.lastPlayerActionMs = nowMs;
    if (!blockerItemId) return;
    if (session.config.tutorialMode === "blocker_lesson" || session.config.index <= 2) {
      const target = resolveUltimateFloatingBlocker(session, blockerItemId);
      this.pointedBlockerId = target?.id ?? blockerItemId;
      this.pointBlockerUntilMs = nowMs + 2800;
    }
  }

  public notifyUnmatchedTrayLand(session: SessionState, nowMs: number): void {
    if (
      session.config.tutorialMode === "undo_intro" &&
      !this.undoIntroShown &&
      session.tray.length >= 2
    ) {
      this.undoIntroShown = true;
      this.undoFlutterUntilMs = nowMs + 1200;
    }
  }

  public getUndoFlutterOffset(nowMs: number, reducedMotion: boolean): number {
    if (reducedMotion || nowMs >= this.undoFlutterUntilMs) return 0;
    const rem = (this.undoFlutterUntilMs - nowMs) / 1200;
    return Math.abs(Math.sin(rem * Math.PI * 4)) * 7;
  }

  public checkAutoFirstMatchSwat(session: SessionState, nowMs: number): string | null {
    if (
      session.config.tutorialMode !== "first_match" ||
      this.firstCupAutoSwatted ||
      session.stepCount > 0
    ) {
      return null;
    }
    if (nowMs - this.levelStartMs < 720) {
      return null;
    }
    this.firstCupAutoSwatted = true;
    this.lastPlayerActionMs = nowMs;
    const firstCup = session.desk.items[0];
    return firstCup ? firstCup.id : null;
  }

  private resolveFirstMatchOpeningPaw(
    session: SessionState,
    layout: StageLayout,
    nowMs: number,
    reducedMotion: boolean,
  ): CatPawActorState | null {
    if (session.config.tutorialMode !== "first_match") return null;
    if (!this.firstCupAutoSwatted && session.stepCount === 0) {
      const cup0 = session.desk.items[0];
      const elapsed = nowMs - this.levelStartMs;
      if (cup0 && elapsed >= 220) {
        const pt = getGridCellCenter(layout, cup0.col, cup0.row);
        const press = Math.max(0, Math.min(1, (elapsed - 480) / 260));
        return { visible: true, targetX: pt.x, targetY: pt.y, pressProgress: press };
      }
    }
    if (session.stepCount === 1 && session.desk.items[0]) {
      return buildHoverPaw(layout, session.desk.items[0], nowMs, reducedMotion);
    }
    return null;
  }

  private resolveIdleOrBlockerTarget(session: SessionState, nowMs: number): DeskItem | null {
    if (this.pointedBlockerId && nowMs < this.pointBlockerUntilMs) {
      return session.desk.items.find((item) => item.id === this.pointedBlockerId) ?? null;
    }
    const isGuided =
      session.config.tutorialMode === "first_match" ||
      session.config.tutorialMode === "blocker_lesson";
    if (isGuided && nowMs - this.lastPlayerActionMs > 4200) {
      return session.desk.items.find((item) => session.floatingIds.has(item.id)) ?? null;
    }
    return null;
  }

  public computeCatPawState(
    session: SessionState,
    layout: StageLayout,
    nowMs: number,
    reducedMotion: boolean,
  ): CatPawActorState {
    if (session.phase !== "PLAYING") {
      return { visible: false, targetX: 0, targetY: 0, pressProgress: 0 };
    }
    const opening = this.resolveFirstMatchOpeningPaw(session, layout, nowMs, reducedMotion);
    if (opening) return opening;

    const target = this.resolveIdleOrBlockerTarget(session, nowMs);
    if (target) return buildHoverPaw(layout, target, nowMs, reducedMotion);

    return { visible: false, targetX: 0, targetY: 0, pressProgress: 0 };
  }
}

function buildHoverPaw(
  layout: StageLayout,
  item: DeskItem,
  nowMs: number,
  reducedMotion: boolean,
): CatPawActorState {
  const pt = getGridCellCenter(layout, item.col, item.row);
  const wave = reducedMotion ? 0 : (Math.sin(nowMs * 0.007) + 1) * 0.3;
  return {
    visible: true,
    targetX: pt.x + 8,
    targetY: pt.y - 4,
    pressProgress: wave,
  };
}

function resolveUltimateFloatingBlocker(
  session: SessionState,
  startItemId: string,
): DeskItem | null {
  const floatingItem = session.desk.items.find(
    (item) => item.id === startItemId && session.floatingIds.has(item.id),
  );
  if (floatingItem) return floatingItem;

  const anyFloating = session.desk.items.find((item) => session.floatingIds.has(item.id));
  return anyFloating ?? null;
}
