import type { SessionState } from "../core/session-reducer";

export class TutorialDirector {
  private levelStartMs = 0;
  private lastPlayerActionMs = 0;
  private undoFlutterUntilMs = 0;
  private undoIntroShown = false;

  public resetForLevel(nowMs: number): void {
    this.levelStartMs = nowMs;
    this.lastPlayerActionMs = nowMs;
    this.undoFlutterUntilMs = 0;
    this.undoIntroShown = false;
  }

  public notifyPlayerTap(nowMs: number): void {
    this.lastPlayerActionMs = nowMs;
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

  public resolveGuidedTileIds(session: SessionState, nowMs: number): readonly string[] {
    if (session.phase !== "PLAYING") return [];

    // Stage 1: gently pulse the 3 matching cups with a clean golden frame (no floating cat paw!)
    if (session.config.tutorialMode === "first_match" && nowMs - this.levelStartMs >= 300) {
      return session.desk.items
        .filter((item) => session.floatingIds.has(item.id))
        .map((item) => item.id);
    }

    // Stage 2: if idle > 4.5s, softly pulse one clickable top tile frame
    if (
      session.config.tutorialMode === "blocker_lesson" &&
      nowMs - this.lastPlayerActionMs > 4500
    ) {
      const top = session.desk.items.find((item) => session.floatingIds.has(item.id));
      return top ? [top.id] : [];
    }

    return [];
  }
}
