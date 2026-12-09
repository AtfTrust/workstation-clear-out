import type { AsciiLevelConfig, CopyCatalog } from "../configs/types";
import { type SessionState, createInitialSession, reduceSession } from "../core/session-reducer";
import type { IPlatformAdapter } from "../infra/interfaces/platform-adapter";
import type { ArtRegistry } from "../render/assets";
import {
  drawBlockedRayOverlay,
  drawDeskItemTile,
  drawItemSpriteFromAtlas,
} from "../render/desk-painter";
import { drawWarmPaperBackdrop } from "../render/home-and-overlay-painter";
import { type HitRegion, type StageLayout, getGridCellCenter } from "../render/layout";
import { drawCatPawOverlay } from "../render/tray-and-cat-painter";
import type { BlockedBumpTween } from "../render/tween";
import {
  ANIME_PALETTE,
  FONT_SIZES,
  drawPaperButton,
  drawRoundedRect,
  drawSoftText,
} from "../render/typography";

const CHEAT_DESKS: readonly AsciiLevelConfig[] = [
  {
    id: "cheat-1",
    index: 0,
    day: "mon",
    clock: "01",
    title: "点一下",
    adProtected: true,
    cols: 3,
    rows: 3,
    // 3 cups, 2 already pre-loaded in tray -> 1 tap clears & flips page!
    layout: [". . .", ". Av .", ". . ."],
    legend: { A: "coffee_cup" },
    difficultyBand: { minBotWinRate: 1, maxBotWinRate: 1 },
  },
  {
    id: "cheat-2",
    index: 1,
    day: "mon",
    clock: "02",
    title: "挡路",
    adProtected: true,
    cols: 3,
    rows: 3,
    // Duck at (0,1) pointing right B>, blocked by floating Mouse at (1,1) pointing down Av!
    layout: [". . .", "B> Av .", ". . ."],
    legend: { A: "wireless_mouse", B: "rubber_duck" },
    difficultyBand: { minBotWinRate: 1, maxBotWinRate: 1 },
  },
  {
    id: "cheat-3",
    index: 2,
    day: "mon",
    clock: "03",
    title: "凑三个",
    adProtected: true,
    cols: 3,
    rows: 3,
    layout: ["Av . B^", ". Av .", ". . A>"],
    legend: { A: "keycap", B: "desk_cactus" },
    difficultyBand: { minBotWinRate: 1, maxBotWinRate: 1 },
  },
];

function buildMiniSession(cardIndex: number): SessionState {
  const base0 = CHEAT_DESKS[0];
  const base1 = CHEAT_DESKS[1];
  const base2 = CHEAT_DESKS[2];

  if (cardIndex === 0 && base0) {
    const fullCfg: AsciiLevelConfig = {
      ...base0,
      layout: ["Av . Av", ". Av .", ". . ."],
    };
    let s = createInitialSession(fullCfg);
    s = reduceSession(s, { type: "TAP_ITEM", itemId: "item_0_0" }).state;
    s = reduceSession(s, { type: "TAP_ITEM", itemId: "item_2_0" }).state;
    return s;
  }
  if (cardIndex === 1 && base1) {
    const fullCfg: AsciiLevelConfig = {
      ...base1,
      layout: ["A^ . A^", "B> Av .", "Bv . Bv"],
    };
    let s = createInitialSession(fullCfg);
    for (const id of ["item_0_0", "item_2_0"]) {
      s = reduceSession(s, { type: "TAP_ITEM", itemId: id }).state;
    }
    return s;
  }
  const fallback = base2 ?? {
    id: "cheat-3",
    index: 2,
    day: "mon" as const,
    clock: "03",
    title: "凑三个",
    adProtected: true,
    cols: 3,
    rows: 3,
    layout: ["Av . .", ". Av .", ". . A>"],
    legend: { A: "keycap" as const },
    difficultyBand: { minBotWinRate: 1, maxBotWinRate: 1 },
  };
  return createInitialSession({
    ...fallback,
    layout: ["Av . .", ". Av .", ". . A>"],
  });
}

export class CheatsheetController {
  private active = false;
  private cardIndex = 0;
  private miniSession: SessionState = buildMiniSession(0);
  private bump: BlockedBumpTween | null = null;
  private bumpOrigin: { col: number; row: number } = { col: 0, row: 0 };
  private cardAdvanceAtMs = 0;
  private finishedAll = false;
  private lastInteractMs = 0;

  public isOpen(): boolean {
    return this.active;
  }

  public open(nowMs: number): void {
    this.active = true;
    this.cardIndex = 0;
    this.finishedAll = false;
    this.cardAdvanceAtMs = 0;
    this.bump = null;
    this.lastInteractMs = nowMs;
    this.miniSession = buildMiniSession(0);
  }

  public close(): void {
    this.active = false;
  }

  public tick(nowMs: number, platform: IPlatformAdapter): void {
    if (!this.active) return;

    if (this.cardAdvanceAtMs > 0 && nowMs >= this.cardAdvanceAtMs) {
      this.cardAdvanceAtMs = 0;
      if (this.cardIndex < 2) {
        this.cardIndex += 1;
        this.miniSession = buildMiniSession(this.cardIndex);
        this.bump = null;
        this.lastInteractMs = nowMs;
      } else {
        this.finishedAll = true;
      }
      return;
    }

    // 6.5s idle -> cat paw auto-demonstrates one tap, then resets or advances!
    if (!this.finishedAll && this.cardAdvanceAtMs === 0 && nowMs - this.lastInteractMs > 6500) {
      const floating = this.miniSession.desk.items.find((item) =>
        this.miniSession.floatingIds.has(item.id),
      );
      if (floating) {
        this.handleItemTap(floating.id, nowMs, platform, true);
      }
    }
  }

  public handleAction(actionId: string, nowMs: number, platform: IPlatformAdapter): boolean {
    if (!this.active) return false;
    if (actionId === "CHEAT_CLOSE") {
      this.close();
      return true;
    }
    if (actionId.startsWith("CHEAT_ITEM_")) {
      const itemId = actionId.replace("CHEAT_ITEM_", "");
      this.handleItemTap(itemId, nowMs, platform, false);
      return true;
    }
    return false;
  }

  private handleCheatEvents(
    events: ReturnType<typeof reduceSession>["events"],
    nowMs: number,
    platform: IPlatformAdapter,
    byCatDemo: boolean,
  ): void {
    for (const ev of events) {
      if (ev.type === "ITEM_BLOCKED") {
        platform.playCue("blocked_wood");
        this.bumpOrigin = { col: ev.item.col, row: ev.item.row };
        this.bump = {
          itemId: ev.item.id,
          blockerItemId: ev.evaluation.blockerItemId,
          blockerObstacleId: ev.evaluation.blockerObstacleId,
          direction: ev.item.direction,
          rayCells: ev.evaluation.rayCells,
          blockerCell: ev.evaluation.blockerCell,
          startMs: nowMs,
          durationMs: 420,
        };
      } else if (ev.type === "ITEM_SLID") {
        platform.playCue(byCatDemo ? "cat_pat" : "land_ceramic");
      } else if (ev.type === "TRIPLET_CLEARED") {
        platform.playCue("match_drawer", 1);
      }
    }
  }

  private handleItemTap(
    itemId: string,
    nowMs: number,
    platform: IPlatformAdapter,
    byCatDemo: boolean,
  ): void {
    if (this.cardAdvanceAtMs > 0 || this.finishedAll) return;
    this.lastInteractMs = nowMs;

    const outcome = reduceSession(this.miniSession, { type: "TAP_ITEM", itemId });
    this.miniSession = outcome.state;
    this.handleCheatEvents(outcome.events, nowMs, platform, byCatDemo);

    if (this.miniSession.desk.items.length === 0) {
      if (byCatDemo) {
        this.miniSession = buildMiniSession(this.cardIndex);
        this.lastInteractMs = nowMs;
      } else {
        this.cardAdvanceAtMs = nowMs + 460;
      }
    }
  }

  private renderMiniBoardItems(
    ctx: CanvasRenderingContext2D,
    art: ArtRegistry,
    miniLayout: StageLayout,
    nowMs: number,
    reducedMotion: boolean,
    hitRegions: HitRegion[],
  ): void {
    const miniCell = miniLayout.deskCellSize;
    drawRoundedRect(
      ctx,
      miniLayout.deskOriginX - 10,
      miniLayout.deskOriginY - 10,
      miniCell * 3 + 20,
      miniCell * 3 + 20,
      18,
    );
    ctx.fillStyle = "#EFE4D0";
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = ANIME_PALETTE.kraftDivider;
    ctx.stroke();

    const bumpActive = this.bump !== null && nowMs - this.bump.startMs < this.bump.durationMs;
    for (const item of this.miniSession.desk.items) {
      drawDeskItemTile(ctx, art, miniLayout, item, {
        isFloating: this.miniSession.floatingIds.has(item.id),
        isPressed: false,
        isShakingBlocker: bumpActive && this.bump?.blockerItemId === item.id,
        bump: this.bump,
        nowMs,
        reducedMotion,
      });

      const pt = getGridCellCenter(miniLayout, item.col, item.row);
      hitRegions.push({
        id: `CHEAT_ITEM_${item.id}`,
        x: pt.x - miniCell / 2,
        y: pt.y - miniCell / 2,
        w: miniCell,
        h: miniCell,
      });
    }
  }

  private renderFooterOrPawHint(
    ctx: CanvasRenderingContext2D,
    art: ArtRegistry,
    miniLayout: StageLayout,
    cardX: number,
    cardY: number,
    cardW: number,
    copy: CopyCatalog,
    nowMs: number,
    reducedMotion: boolean,
    hitRegions: HitRegion[],
  ): void {
    if (this.finishedAll) {
      const btnW = cardW - 64;
      const btnX = cardX + 32;
      drawPaperButton(
        ctx,
        btnX,
        cardY + 354,
        btnW,
        50,
        copy.cheatDone,
        "green",
        false,
        FONT_SIZES.cta,
      );
      hitRegions.push({ id: "CHEAT_CLOSE", x: btnX, y: cardY + 354, w: btnW, h: 54 });
      return;
    }
    if (nowMs - this.lastInteractMs <= 3800) return;

    const target = this.miniSession.desk.items.find((i) => this.miniSession.floatingIds.has(i.id));
    if (!target) return;
    const pt = getGridCellCenter(miniLayout, target.col, target.row);
    drawCatPawOverlay(ctx, art, {
      visible: true,
      targetX: pt.x + 6,
      targetY: pt.y - 2,
      pressProgress: reducedMotion ? 0 : (Math.sin(nowMs * 0.008) + 1) * 0.35,
    });
  }

  public render(
    ctx: CanvasRenderingContext2D,
    art: ArtRegistry,
    stageLayout: StageLayout,
    copy: CopyCatalog,
    nowMs: number,
    reducedMotion: boolean,
    hitRegions: HitRegion[],
  ): void {
    if (!this.active) return;

    const { cardX, cardY, cardW } = drawWarmPaperBackdrop(ctx, stageLayout, 420);
    const closeX = cardX + cardW - 48;
    const closeY = cardY + 12;
    drawPaperButton(ctx, closeX, closeY, 36, 36, "✕", "cream", false, FONT_SIZES.body);
    hitRegions.push({ id: "CHEAT_CLOSE", x: closeX - 4, y: closeY - 4, w: 44, h: 44 });

    drawStepDots(ctx, cardX + 28, cardY + 30, this.cardIndex, this.finishedAll);

    const titles = [copy.cheatCard1, copy.cheatCard2, copy.cheatCard3];
    drawSoftText(ctx, titles[this.cardIndex] ?? copy.cheatCard1, cardX + cardW / 2, cardY + 68, {
      size: FONT_SIZES.title,
      weight: "700",
    });

    const miniCell = 62;
    const miniLayout: StageLayout = {
      ...stageLayout,
      deskCellSize: miniCell,
      deskOriginX: Math.round(cardX + (cardW - miniCell * 3) / 2),
      deskOriginY: cardY + 102,
    };

    this.renderMiniBoardItems(ctx, art, miniLayout, nowMs, reducedMotion, hitRegions);
    drawBlockedRayOverlay(
      ctx,
      miniLayout,
      this.bump,
      this.bumpOrigin.col,
      this.bumpOrigin.row,
      nowMs,
    );
    drawMiniThreeSlotTray(ctx, art, cardX, cardY + 314, cardW, this.miniSession);
    this.renderFooterOrPawHint(
      ctx,
      art,
      miniLayout,
      cardX,
      cardY,
      cardW,
      copy,
      nowMs,
      reducedMotion,
      hitRegions,
    );
  }
}

function drawStepDots(
  ctx: CanvasRenderingContext2D,
  startX: number,
  y: number,
  cardIndex: number,
  finishedAll: boolean,
): void {
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.arc(startX + i * 16, y, i === cardIndex ? 5 : 3.8, 0, Math.PI * 2);
    ctx.fillStyle =
      i < cardIndex || finishedAll
        ? ANIME_PALETTE.ctaGreen
        : i === cardIndex
          ? ANIME_PALETTE.tapeAmber
          : "#D8C6B0";
    ctx.fill();
  }
}

function drawMiniThreeSlotTray(
  ctx: CanvasRenderingContext2D,
  art: ArtRegistry,
  cardX: number,
  trayY: number,
  cardW: number,
  session: SessionState,
): void {
  const slotS = 44;
  const gap = 8;
  const boxW = slotS * 3 + gap * 2 + 20;
  const boxH = slotS + 16;
  const bx = cardX + (cardW - boxW) / 2;

  drawRoundedRect(ctx, bx, trayY, boxW, boxH, 14);
  ctx.fillStyle = ANIME_PALETTE.kraftOuter;
  ctx.fill();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = ANIME_PALETTE.lineBrown;
  ctx.stroke();

  for (let i = 0; i < 3; i += 1) {
    const sx = bx + 10 + i * (slotS + gap);
    const sy = trayY + 8;
    drawRoundedRect(ctx, sx, sy, slotS, slotS, 10);
    ctx.fillStyle = ANIME_PALETTE.kraftInner;
    ctx.fill();

    const entry = session.tray[i];
    if (entry) {
      drawItemSpriteFromAtlas(
        ctx,
        art,
        entry.itemType,
        sx + slotS / 2,
        sy + slotS / 2,
        slotS * 0.8,
      );
    }
  }
}
