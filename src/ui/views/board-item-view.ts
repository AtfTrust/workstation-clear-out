import type { BoardTile, SlideCheckResult } from "../../core/topology/slide-topology";

export const MIN_HITBOX_PT = 44;
export const PRESS_PREVIEW_SCALE = 1.12;
export const DRAG_CANCEL_THRESHOLD_PX = 24;
export const BLOCKED_SHAKE_AMPLITUDE_PX = 6;
export const BLOCKER_FLASH_DURATION_MS = 400;

export interface HitBoxRect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface PointerUpResult {
  readonly confirmedTileId: string | null;
  readonly wasCancelled: boolean;
}

export interface BlockedFeedbackResult {
  readonly offsetPx: number;
  readonly flashBlockerIds: readonly string[];
}

export interface PointerGestureState {
  readonly activeTileId: string | null;
  readonly scale: number;
  readonly showDirectionArrow: boolean;
  readonly cancelledByDragOut: boolean;
}

export function computeExpandedHitBox(tile: Readonly<BoardTile>): HitBoxRect {
  const width = Math.max(MIN_HITBOX_PT, tile.width);
  const height = Math.max(MIN_HITBOX_PT, tile.height);
  const x = tile.x - (width - tile.width) / 2;
  const y = tile.y - (height - tile.height) / 2;
  return { x, y, width, height };
}

export function isPointInsideHitBox(px: number, py: number, box: Readonly<HitBoxRect>): boolean {
  return px >= box.x && px <= box.x + box.width && py >= box.y && py <= box.y + box.height;
}

export function distanceOutsideHitBox(px: number, py: number, box: Readonly<HitBoxRect>): number {
  const dx = Math.max(box.x - px, 0, px - (box.x + box.width));
  const dy = Math.max(box.y - py, 0, py - (box.y + box.height));
  return Math.hypot(dx, dy);
}

export class BoardGestureController {
  private pressedTile: BoardTile | null = null;
  private hitBox: HitBoxRect | null = null;
  private cancelled = false;

  public onPointerDown(tile: Readonly<BoardTile>): PointerGestureState {
    this.pressedTile = tile;
    this.hitBox = computeExpandedHitBox(tile);
    this.cancelled = false;
    return {
      activeTileId: tile.id,
      scale: PRESS_PREVIEW_SCALE,
      showDirectionArrow: true,
      cancelledByDragOut: false
    };
  }

  public onPointerMove(px: number, py: number): PointerGestureState {
    if (!this.pressedTile || !this.hitBox) {
      return { activeTileId: null, scale: 1, showDirectionArrow: false, cancelledByDragOut: false };
    }
    const outDist = distanceOutsideHitBox(px, py, this.hitBox);
    if (outDist > DRAG_CANCEL_THRESHOLD_PX) {
      this.cancelled = true;
    }
    return {
      activeTileId: this.cancelled ? null : this.pressedTile.id,
      scale: this.cancelled ? 1 : PRESS_PREVIEW_SCALE,
      showDirectionArrow: !this.cancelled,
      cancelledByDragOut: this.cancelled
    };
  }

  public onPointerUp(): PointerUpResult {
    const confirmedTileId = !this.cancelled && this.pressedTile ? this.pressedTile.id : null;
    const wasCancelled = this.cancelled;
    this.pressedTile = null;
    this.hitBox = null;
    this.cancelled = false;
    return { confirmedTileId, wasCancelled };
  }

  public static computeBlockedFeedback(
    check: Readonly<SlideCheckResult>,
    elapsedMs: number
  ): BlockedFeedbackResult {
    if (check.canSlide || elapsedMs >= BLOCKER_FLASH_DURATION_MS) {
      return { offsetPx: 0, flashBlockerIds: [] };
    }
    const decay = 1 - elapsedMs / BLOCKER_FLASH_DURATION_MS;
    const wave = Math.sin((elapsedMs / BLOCKER_FLASH_DURATION_MS) * Math.PI * 6);
    return {
      offsetPx: wave * BLOCKED_SHAKE_AMPLITUDE_PX * decay,
      flashBlockerIds: check.blockerIds
    };
  }
}
