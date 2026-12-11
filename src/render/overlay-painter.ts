import { COZY_TOKENS } from "../configs/theme-tokens";
import type {
  AsciiLevelConfig,
  ChapterId,
  CopyCatalog,
  CozyAtlasManifest,
  DailyTaskId,
  FilterCategoryId,
  FontMetricsTable,
  PropKind,
  SaveV4,
  TeashopItemConfig,
} from "../configs/types";
import type { CozyLayoutRects } from "../core/cozy-layout";
import {
  DAILY_CHECK_IN_REWARDS,
  DAILY_TASK_SPECS,
  formatCompactCurrency,
  getChapterTitle,
} from "../core/teashop-meta";
import { type CozyArtRegistry, drawCozySprite } from "./assets";
import {
  type CozyIconId,
  type HitRegion,
  drawCookieCloseButton,
  drawCozyIcon,
  drawJellyButton,
  drawPolkaDotPanel,
  pushBoxHitRegion,
} from "./jelly-components";
import { drawCozyStrokeText } from "./stroke-text-cache";
import { buildRoundedRectPath, drawPlainCozyText } from "./typography";

export interface ModalCardFrame {
  readonly cardX: number;
  readonly cardY: number;
  readonly cardW: number;
  readonly cardH: number;
}

export interface ModalBaseOptions {
  readonly copy: CopyCatalog;
  readonly pressedId?: string | null;
  readonly manifest?: CozyAtlasManifest | null;
  readonly fontMetrics?: FontMetricsTable | null;
}

export interface CheckInModalOptions extends ModalBaseOptions {
  readonly save: SaveV4;
  readonly todayIso: string;
}

export interface DailyTaskProgressSnapshot {
  readonly clear_1_stage: number;
  readonly upgrade_2_segs: number;
  readonly match_30_trios: number;
}

export interface DailyTasksModalOptions extends ModalBaseOptions {
  readonly save: SaveV4;
  readonly todayIso: string;
  readonly progress: DailyTaskProgressSnapshot;
}

export interface ShelfCatalogModalOptions extends ModalBaseOptions {
  readonly save: SaveV4;
  readonly items: readonly TeashopItemConfig[];
  readonly activeFilter: FilterCategoryId;
  readonly pageIndex?: number;
}

export interface StageMapModalOptions extends ModalBaseOptions {
  readonly save: SaveV4;
  readonly levels: readonly AsciiLevelConfig[];
  readonly selectedLevelIndex: number;
  readonly pageIndex: number;
}

export interface PauseModalOptions extends ModalBaseOptions {
  readonly save: SaveV4;
  readonly inPlayScene: boolean;
}

export interface BoxFullModalOptions extends ModalBaseOptions {
  readonly adProtected: boolean;
  readonly walletCoins: number;
  readonly coinRescueCost: number;
  readonly canFreeRescue: boolean;
}

export interface StageClearModalSummary {
  readonly stageNumber: number;
  readonly stageTitle: string;
  readonly isDaily: boolean;
  readonly hasNextStage: boolean;
  readonly starsEarned: 1 | 2 | 3;
  readonly coinsAwarded: number;
  readonly sugarGemsAwarded: number;
}

export interface StageClearModalOptions extends ModalBaseOptions {
  readonly summary: StageClearModalSummary;
}

const PROP_BADGE_ICON: Readonly<Record<PropKind, CozyIconId>> = {
  undo: "undo",
  shuffle: "shuffle",
  moveOut: "moveOut",
  expandSlot: "plus",
  eliminatePair: "sparkle",
};

function drawCozyModalBackdropCard(
  ctx: CanvasRenderingContext2D,
  art: CozyArtRegistry,
  layout: CozyLayoutRects,
  title: string,
  cardH: number,
  showCloseBtn: boolean,
  hitRegions: HitRegion[],
  opts: ModalBaseOptions,
): ModalCardFrame {
  ctx.save();
  ctx.fillStyle = COZY_TOKENS.colors.modalMask;
  ctx.fillRect(0, 0, layout.viewport.width, layout.viewport.height);

  const cardW = Math.min(354, layout.stageRect.width - 24);
  const cardX = Math.round(layout.stageRect.left + (layout.stageRect.width - cardW) / 2);
  const cardY = Math.round(layout.stageRect.top + (layout.stageRect.height - cardH) / 2 + 12);

  drawPolkaDotPanel(ctx, cardX, cardY, cardW, cardH, COZY_TOKENS.radii.drawerPanel);

  const plateW = Math.min(200, Math.max(146, title.length * 24 + 44));
  const plateH = 42;
  const plateX = cardX + (cardW - plateW) / 2;
  const plateY = cardY - 21;
  drawJellyButton(ctx, {
    x: plateX,
    y: plateY,
    w: plateW,
    h: plateH,
    radius: COZY_TOKENS.radii.unlockPlate,
    variant: "honey",
    lipHeight: 5,
    topHighlightHeight: 2,
    gradient: "linear",
    highlightTier: "none",
    dropShadowY: 3,
    label: title,
    fontSize: 20,
    strokeWidth: 5.5,
    ...(opts.fontMetrics ? { fontMetrics: opts.fontMetrics } : {}),
  });

  const duckW = 62;
  const duckH = Math.round(duckW * 0.897);
  drawCozySprite(
    ctx,
    art,
    opts.manifest ?? art.manifest,
    "mascot_peek_duck",
    cardX + 18,
    cardY - duckH + 6,
    duckW,
    duckH,
    { contain: true },
  );

  if (showCloseBtn) {
    const closeX = cardX + cardW - 34;
    const closeY = cardY - 16;
    drawCookieCloseButton(ctx, closeX, closeY, 40, opts.pressedId === "MODAL_CLOSE");
    pushBoxHitRegion(hitRegions, "MODAL_CLOSE", closeX, closeY, 40, 40);
  }
  ctx.restore();

  return { cardX, cardY, cardW, cardH };
}

function drawInnerCreamBox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r = 16,
  highlighted = false,
): void {
  buildRoundedRectPath(ctx, x, y + 2, w, h, r);
  ctx.fillStyle = COZY_TOKENS.colors.cardLip;
  ctx.fill();

  buildRoundedRectPath(ctx, x, y, w, h, r);
  ctx.fillStyle = highlighted ? "#FFF5D6" : COZY_TOKENS.colors.cardBg;
  ctx.fill();

  const bw = 2;
  buildRoundedRectPath(ctx, x + 1, y + 1, w - 2, h - 2, Math.max(0, r - 1));
  ctx.lineWidth = bw;
  ctx.strokeStyle = highlighted ? COZY_TOKENS.colors.cocoaStroke : COZY_TOKENS.colors.cardLine;
  ctx.stroke();
}

function drawCheckInPropCornerBadge(
  ctx: CanvasRenderingContext2D,
  prop: PropKind,
  x: number,
  y: number,
): void {
  drawJellyButton(ctx, {
    x,
    y,
    w: 20,
    h: 20,
    radius: 10,
    variant: prop === "moveOut" ? "peach" : "mint",
    borderWidth: 2,
    lipHeight: 2,
    highlightTier: "none",
    dropShadowY: 1,
  });
  drawCozyIcon(ctx, PROP_BADGE_ICON[prop], x + 3.5, y + 3, 13);
}

function drawCheckInSmallDayCell(
  ctx: CanvasRenderingContext2D,
  dayIdx: number,
  cx: number,
  cy: number,
  cellW: number,
  cellH: number,
  activeDayIdx: number,
  claimedToday: boolean,
  doneText: string,
): void {
  const spec = DAILY_CHECK_IN_REWARDS[dayIdx];
  if (!spec) return;
  const isToday = !claimedToday && dayIdx === activeDayIdx;
  const isPrevClaimed = claimedToday && dayIdx === (activeDayIdx + 6) % 7;
  const isDone = dayIdx < activeDayIdx || isPrevClaimed;

  drawInnerCreamBox(ctx, cx, cy, cellW, cellH, 16, isToday);
  drawPlainCozyText(
    ctx,
    `第${spec.day}天`,
    cx + (spec.bonusProp ? cellW / 2 - 6 : cellW / 2),
    cy + 16,
    {
      size: 12,
      color: COZY_TOKENS.colors.cinnamon,
    },
  );

  if (spec.bonusProp) {
    drawCheckInPropCornerBadge(ctx, spec.bonusProp, cx + cellW - 22, cy + 4);
  }

  const iconLeft = cx + Math.max(12, Math.round((cellW - 64) / 2));
  drawCozyIcon(ctx, "coin", iconLeft, cy + 30, 18);
  drawPlainCozyText(ctx, `+${spec.coins}`, iconLeft + 22, cy + 39, {
    size: 13,
    color: COZY_TOKENS.colors.facilityName,
    align: "left",
  });
  drawCozyIcon(ctx, "sugar_gem", iconLeft + 1, cy + 54, 16);
  drawPlainCozyText(ctx, isDone ? doneText : `+${spec.sugarGems}`, iconLeft + 22, cy + 62, {
    size: 12,
    color: isDone ? COZY_TOKENS.colors.mintLip : COZY_TOKENS.colors.facilityName,
    align: "left",
  });
}

function drawCheckInDay7Banner(
  ctx: CanvasRenderingContext2D,
  padX: number,
  d7Y: number,
  innerW: number,
  highlighted: boolean,
): void {
  const day7 = DAILY_CHECK_IN_REWARDS[6];
  if (!day7) return;
  drawInnerCreamBox(ctx, padX, d7Y, innerW, 64, 16, highlighted);
  drawPlainCozyText(ctx, "第7天大礼", padX + 48, d7Y + 32, {
    size: 14,
    color: COZY_TOKENS.colors.facilityName,
  });
  drawCozyIcon(ctx, "coin", padX + 98, d7Y + 22, 20);
  drawPlainCozyText(ctx, `+${day7.coins}`, padX + 122, d7Y + 32, {
    size: 14,
    color: COZY_TOKENS.colors.facilityName,
    align: "left",
  });
  drawCozyIcon(ctx, "sugar_gem", padX + 174, d7Y + 22, 20);
  drawPlainCozyText(ctx, `+${day7.sugarGems}`, padX + 198, d7Y + 32, {
    size: 14,
    color: COZY_TOKENS.colors.facilityName,
    align: "left",
  });
  if (day7.bonusProp) {
    drawCheckInPropCornerBadge(ctx, day7.bonusProp, padX + 244, d7Y + 22);
    drawPlainCozyText(ctx, "+1", padX + 268, d7Y + 32, {
      size: 13,
      color: COZY_TOKENS.colors.facilityName,
      align: "left",
    });
  }
}

export function drawCheckInModal(
  ctx: CanvasRenderingContext2D,
  art: CozyArtRegistry,
  layout: CozyLayoutRects,
  opts: CheckInModalOptions,
  hitRegions: HitRegion[],
): void {
  const frame = drawCozyModalBackdropCard(
    ctx,
    art,
    layout,
    opts.copy.checkInTitle,
    386,
    true,
    hitRegions,
    opts,
  );
  const claimedToday = opts.save.lastCheckInDate === opts.todayIso;
  const activeDayIdx = opts.save.checkInDay % 7;

  const padX = frame.cardX + 16;
  const innerW = frame.cardW - 32;
  const gap = 8;
  const cellW3 = Math.floor((innerW - gap * 2) / 3);
  const cellH = 82;

  for (let i = 0; i < 6; i++) {
    const col = i % 3;
    const row = Math.trunc(i / 3);
    drawCheckInSmallDayCell(
      ctx,
      i,
      padX + col * (cellW3 + gap),
      frame.cardY + 38 + row * (cellH + 10),
      cellW3,
      cellH,
      activeDayIdx,
      claimedToday,
      opts.copy.checkInDone,
    );
  }

  drawCheckInDay7Banner(ctx, padX, frame.cardY + 224, innerW, !claimedToday && activeDayIdx === 6);

  const btnW = 196;
  const btnH = 54;
  const btnX = frame.cardX + (frame.cardW - btnW) / 2;
  const btnY = frame.cardY + frame.cardH - 72;
  drawJellyButton(ctx, {
    x: btnX,
    y: btnY,
    w: btnW,
    h: btnH,
    radius: 20,
    variant: claimedToday ? "honey" : "mint",
    label: claimedToday ? opts.copy.checkInDone : opts.copy.checkInClaim,
    fontSize: 20,
    strokeWidth: 5.5,
    pressed: opts.pressedId === "CHECK_IN_CLAIM",
    ...(opts.fontMetrics ? { fontMetrics: opts.fontMetrics } : {}),
  });
  if (!claimedToday) {
    pushBoxHitRegion(hitRegions, "CHECK_IN_CLAIM", btnX, btnY, btnW, btnH);
  }
}

const TASK_IDS_ORDER: readonly DailyTaskId[] = [
  "clear_1_stage",
  "upgrade_2_segs",
  "match_30_trios",
];

function resolveTaskActionSpec(
  claimed: boolean,
  ready: boolean,
  copy: CopyCatalog,
): { readonly label: string; readonly variant: "sky" | "mint" | "honey" } {
  if (claimed) return { label: copy.taskDone, variant: "sky" };
  if (ready) return { label: copy.taskClaim, variant: "mint" };
  return { label: copy.taskGo, variant: "honey" };
}

function drawOneDailyTaskRow(
  ctx: CanvasRenderingContext2D,
  taskId: DailyTaskId,
  padX: number,
  ry: number,
  rowW: number,
  rowH: number,
  claimed: boolean,
  opts: DailyTasksModalOptions,
  hitRegions: HitRegion[],
): void {
  const spec = DAILY_TASK_SPECS[taskId];
  const cur = Math.min(spec.targetCount, opts.progress[taskId]);
  const ready = cur >= spec.targetCount && !claimed;

  drawInnerCreamBox(ctx, padX, ry, rowW, rowH, 18, ready);
  drawPlainCozyText(ctx, `${spec.title} (${cur}/${spec.targetCount})`, padX + 14, ry + 28, {
    size: 16,
    color: COZY_TOKENS.colors.facilityName,
    align: "left",
  });

  drawCozyIcon(ctx, "coin", padX + 14, ry + 50, 20);
  drawPlainCozyText(ctx, `+${spec.coins}`, padX + 38, ry + 60, {
    size: 14,
    color: COZY_TOKENS.colors.cinnamon,
    align: "left",
  });
  drawCozyIcon(ctx, "sugar_gem", padX + 88, ry + 50, 20);
  drawPlainCozyText(ctx, `+${spec.sugarGems}`, padX + 112, ry + 60, {
    size: 14,
    color: COZY_TOKENS.colors.cinnamon,
    align: "left",
  });

  const bx = padX + rowW - 96;
  const by = ry + 22;
  const hitId = `TASK_ACTION_${taskId}`;
  const btnSpec = resolveTaskActionSpec(claimed, ready, opts.copy);
  drawJellyButton(ctx, {
    x: bx,
    y: by,
    w: 84,
    h: 48,
    radius: 16,
    variant: btnSpec.variant,
    label: btnSpec.label,
    fontSize: 16,
    strokeWidth: 4.8,
    pressed: opts.pressedId === hitId,
    ...(opts.fontMetrics ? { fontMetrics: opts.fontMetrics } : {}),
  });
  if (!claimed) {
    pushBoxHitRegion(hitRegions, hitId, bx, by, 84, 48);
  }
}

export function drawDailyTasksModal(
  ctx: CanvasRenderingContext2D,
  art: CozyArtRegistry,
  layout: CozyLayoutRects,
  opts: DailyTasksModalOptions,
  hitRegions: HitRegion[],
): void {
  const frame = drawCozyModalBackdropCard(
    ctx,
    art,
    layout,
    opts.copy.taskTitle,
    370,
    true,
    hitRegions,
    opts,
  );
  const claimedSet = new Set(opts.save.taskClaimsByDate[opts.todayIso] ?? []);
  const padX = frame.cardX + 16;
  const rowW = frame.cardW - 32;
  const rowH = 92;

  for (let i = 0; i < TASK_IDS_ORDER.length; i++) {
    const taskId = TASK_IDS_ORDER[i];
    if (!taskId) continue;
    drawOneDailyTaskRow(
      ctx,
      taskId,
      padX,
      frame.cardY + 42 + i * (rowH + 12),
      rowW,
      rowH,
      claimedSet.has(taskId),
      opts,
      hitRegions,
    );
  }
}

const SHELF_FILTERS: readonly { readonly id: FilterCategoryId; readonly key: keyof CopyCatalog }[] =
  [
    { id: "all", key: "filterAll" },
    { id: "drink", key: "filterDrink" },
    { id: "bento", key: "filterBento" },
    { id: "dessert", key: "filterDessert" },
    { id: "snack", key: "filterSnack" },
  ];

function drawShelfCatalogCell(
  ctx: CanvasRenderingContext2D,
  art: CozyArtRegistry,
  item: TeashopItemConfig,
  unlocked: boolean,
  x: number,
  y: number,
  w: number,
  h: number,
  opts: ShelfCatalogModalOptions,
): void {
  drawInnerCreamBox(ctx, x, y, w, h, 16, unlocked);
  const iconBox = 52;
  drawCozySprite(
    ctx,
    art,
    opts.manifest ?? art.manifest,
    item.id,
    x + (w - iconBox) / 2,
    y + 7,
    iconBox,
    iconBox,
    { contain: true, alpha: unlocked ? 1 : 0.35 },
  );
  drawPlainCozyText(ctx, unlocked ? item.name : opts.copy.itemLocked, x + w / 2, y + h - 30, {
    size: 13,
    color: unlocked ? COZY_TOKENS.colors.facilityName : COZY_TOKENS.colors.cinnamon,
  });
  drawPlainCozyText(
    ctx,
    unlocked ? `${opts.copy.itemUnlocked} +${item.priceCoins}` : item.tagLine,
    x + w / 2,
    y + h - 13,
    {
      size: 11,
      color: unlocked ? COZY_TOKENS.colors.mintLip : COZY_TOKENS.colors.cinnamon,
    },
  );
}

function drawShelfFilterBar(
  ctx: CanvasRenderingContext2D,
  padX: number,
  chipY: number,
  innerW: number,
  opts: ShelfCatalogModalOptions,
  hitRegions: HitRegion[],
): void {
  const chipW = Math.floor((innerW - 6 * 4) / 5);
  for (let i = 0; i < SHELF_FILTERS.length; i++) {
    const f = SHELF_FILTERS[i];
    if (!f) continue;
    const cx = padX + i * (chipW + 6);
    const active = opts.activeFilter === f.id;
    drawJellyButton(ctx, {
      x: cx,
      y: chipY,
      w: chipW,
      h: 28,
      radius: 14,
      variant: active ? "honey" : "peach",
      borderWidth: 2,
      lipHeight: 2.5,
      highlightTier: "none",
      dropShadowY: 1.5,
    });
    drawPlainCozyText(ctx, opts.copy[f.key], cx + chipW / 2, chipY + 14, {
      size: 13,
      color: COZY_TOKENS.colors.cocoaStroke,
    });
    pushBoxHitRegion(hitRegions, `SHELF_FILTER_${f.id}`, cx, chipY, chipW, 28);
  }
}

function drawShelfPaginationBar(
  ctx: CanvasRenderingContext2D,
  frame: ModalCardFrame,
  page: number,
  totalPages: number,
  opts: ShelfCatalogModalOptions,
  hitRegions: HitRegion[],
): void {
  const py = frame.cardY + frame.cardH - 44;
  const cx = frame.cardX + frame.cardW / 2;

  drawJellyButton(ctx, {
    x: cx - 88,
    y: py,
    w: 40,
    h: 30,
    radius: 13,
    variant: "peach",
    highlightTier: "none",
    lipHeight: 2.5,
    label: "<",
    fontSize: 15,
    strokeWidth: 4.2,
    pressed: opts.pressedId === "SHELF_PAGE_PREV",
    ...(opts.fontMetrics ? { fontMetrics: opts.fontMetrics } : {}),
  });
  pushBoxHitRegion(hitRegions, "SHELF_PAGE_PREV", cx - 88, py, 40, 30);

  drawJellyButton(ctx, {
    x: cx - 38,
    y: py,
    w: 76,
    h: 30,
    radius: 13,
    variant: "honey",
    highlightTier: "none",
    lipHeight: 2.5,
    label: `${page + 1}/${totalPages}`,
    fontSize: 14,
    strokeWidth: 4,
    ...(opts.fontMetrics ? { fontMetrics: opts.fontMetrics } : {}),
  });
  pushBoxHitRegion(hitRegions, "SHELF_PAGE_NEXT", cx - 38, py, 76, 30);

  drawJellyButton(ctx, {
    x: cx + 48,
    y: py,
    w: 40,
    h: 30,
    radius: 13,
    variant: "peach",
    highlightTier: "none",
    lipHeight: 2.5,
    label: ">",
    fontSize: 15,
    strokeWidth: 4.2,
    pressed: opts.pressedId === "SHELF_PAGE_NEXT",
    ...(opts.fontMetrics ? { fontMetrics: opts.fontMetrics } : {}),
  });
  pushBoxHitRegion(hitRegions, "SHELF_PAGE_NEXT", cx + 48, py, 40, 30);
}

export function drawShelfCatalogModal(
  ctx: CanvasRenderingContext2D,
  art: CozyArtRegistry,
  layout: CozyLayoutRects,
  opts: ShelfCatalogModalOptions,
  hitRegions: HitRegion[],
): void {
  const frame = drawCozyModalBackdropCard(
    ctx,
    art,
    layout,
    opts.copy.shelfModalTitle,
    476,
    true,
    hitRegions,
    opts,
  );
  const padX = frame.cardX + 14;
  const innerW = frame.cardW - 28;
  const chipY = frame.cardY + 34;

  drawShelfFilterBar(ctx, padX, chipY, innerW, opts, hitRegions);

  const filtered =
    opts.activeFilter === "all"
      ? opts.items
      : opts.items.filter((it) => it.category === opts.activeFilter);
  const pageSize = 9;
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const page = Math.max(0, Math.min(totalPages - 1, opts.pageIndex ?? 0));
  const visible = filtered.slice(page * pageSize, (page + 1) * pageSize);
  const unlockedSet = new Set(opts.save.unlockedItems);

  const gap = 8;
  const colW = Math.floor((innerW - gap * 2) / 3);
  const cellH = 104;
  const gridTop = chipY + 40;

  for (let i = 0; i < visible.length; i++) {
    const item = visible[i];
    if (!item) continue;
    const col = i % 3;
    const row = Math.trunc(i / 3);
    drawShelfCatalogCell(
      ctx,
      art,
      item,
      unlockedSet.has(item.id),
      padX + col * (colW + gap),
      gridTop + row * (cellH + 8),
      colW,
      cellH,
      opts,
    );
  }

  if (totalPages > 1) {
    drawShelfPaginationBar(ctx, frame, page, totalPages, opts, hitRegions);
  }
}

function drawStageCellNode(
  ctx: CanvasRenderingContext2D,
  lvl: AsciiLevelConfig,
  idx: number,
  unlocked: boolean,
  selected: boolean,
  stars: 0 | 1 | 2 | 3,
  x: number,
  y: number,
  w: number,
  h: number,
  opts: StageMapModalOptions,
): void {
  const stageNumText = String(lvl.stageNumber || idx + 1);
  if (!unlocked) {
    drawInnerCreamBox(ctx, x, y, w, h, 16, false);
    drawPlainCozyText(ctx, stageNumText, x + w / 2, y + 19, {
      size: 15,
      color: COZY_TOKENS.colors.cinnamon,
    });
    drawCozyIcon(ctx, "lock", x + w / 2 - 8, y + h - 24, 16);
    return;
  }

  drawJellyButton(ctx, {
    x,
    y,
    w,
    h,
    radius: 16,
    variant: selected ? "honey" : "mint",
    borderWidth: 2.5,
    lipHeight: 4,
    highlightTier: "none",
    dropShadowY: 2,
  });
  if (lvl.isBoss) {
    drawCozyIcon(ctx, "sparkle", x + w - 16, y + 4, 12, {
      fill: selected ? COZY_TOKENS.colors.peach : COZY_TOKENS.colors.honey,
    });
  }
  drawCozyStrokeText(ctx, x + w / 2, y + 20, {
    text: stageNumText,
    fontSize: 16,
    strokeWidth: 4.5,
    ...(opts.fontMetrics ? { fontMetrics: opts.fontMetrics } : {}),
  });
  for (let s = 0; s < 3; s++) {
    drawCozyIcon(ctx, "star_award", x + w / 2 - 20 + s * 14, y + h - 21, 12, {
      lit: s < stars,
    });
  }
}

export function drawStageMapModal(
  ctx: CanvasRenderingContext2D,
  art: CozyArtRegistry,
  layout: CozyLayoutRects,
  opts: StageMapModalOptions,
  hitRegions: HitRegion[],
): void {
  const frame = drawCozyModalBackdropCard(
    ctx,
    art,
    layout,
    opts.copy.stageSelectTitle,
    468,
    true,
    hitRegions,
    opts,
  );
  const padX = frame.cardX + 16;
  const innerW = frame.cardW - 32;
  const perPage = 16;
  const totalPages = Math.max(1, Math.ceil(opts.levels.length / perPage));
  const page = Math.max(0, Math.min(totalPages - 1, opts.pageIndex));

  const navY = frame.cardY + 34;
  drawJellyButton(ctx, {
    x: padX,
    y: navY,
    w: 44,
    h: 32,
    radius: 14,
    variant: "peach",
    lipHeight: 3,
    highlightTier: "none",
    label: "<",
    fontSize: 16,
    strokeWidth: 4.5,
    ...(opts.fontMetrics ? { fontMetrics: opts.fontMetrics } : {}),
  });
  pushBoxHitRegion(hitRegions, "STAGE_PAGE_PREV", padX, navY, 44, 32);

  const chapterNum = Math.max(1, Math.min(5, page + 1)) as ChapterId;
  drawPlainCozyText(
    ctx,
    `第${chapterNum}章 · ${getChapterTitle(chapterNum)}`,
    frame.cardX + frame.cardW / 2,
    navY + 16,
    {
      size: 15,
      color: COZY_TOKENS.colors.facilityName,
    },
  );

  drawJellyButton(ctx, {
    x: padX + innerW - 44,
    y: navY,
    w: 44,
    h: 32,
    radius: 14,
    variant: "peach",
    lipHeight: 3,
    highlightTier: "none",
    label: ">",
    fontSize: 16,
    strokeWidth: 4.5,
    ...(opts.fontMetrics ? { fontMetrics: opts.fontMetrics } : {}),
  });
  pushBoxHitRegion(hitRegions, "STAGE_PAGE_NEXT", padX + innerW - 44, navY, 44, 32);

  const gap = 8;
  const cellW = Math.floor((innerW - gap * 3) / 4);
  const cellH = 62;
  const gridTop = navY + 42;
  const startIdx = page * perPage;

  for (let i = 0; i < perPage; i++) {
    const levelIdx = startIdx + i;
    const lvl = opts.levels[levelIdx];
    if (!lvl) continue;
    const col = i % 4;
    const row = Math.trunc(i / 4);
    const cx = padX + col * (cellW + gap);
    const cy = gridTop + row * (cellH + 8);
    const unlocked = levelIdx <= opts.save.unlockedLevelIndex;
    const stars = opts.save.bestStarsByLevel[lvl.id] ?? 0;

    drawStageCellNode(
      ctx,
      lvl,
      levelIdx,
      unlocked,
      levelIdx === opts.selectedLevelIndex,
      stars,
      cx,
      cy,
      cellW,
      cellH,
      opts,
    );
    if (unlocked) {
      pushBoxHitRegion(hitRegions, `STAGE_SELECT_${levelIdx}`, cx, cy, cellW, cellH);
    }
  }

  const btnY = frame.cardY + frame.cardH - 68;
  const halfW = Math.floor((innerW - 12) / 2);
  drawJellyButton(ctx, {
    x: padX,
    y: btnY,
    w: halfW,
    h: 50,
    radius: 18,
    variant: "honey",
    label: opts.copy.dailySpecial,
    fontSize: 17,
    strokeWidth: 5,
    pressed: opts.pressedId === "START_DAILY_SPECIAL",
    ...(opts.fontMetrics ? { fontMetrics: opts.fontMetrics } : {}),
  });
  pushBoxHitRegion(hitRegions, "START_DAILY_SPECIAL", padX, btnY, halfW, 50);

  drawJellyButton(ctx, {
    x: padX + halfW + 12,
    y: btnY,
    w: halfW,
    h: 50,
    radius: 18,
    variant: "mint",
    label: opts.copy.startStage,
    fontSize: 18,
    strokeWidth: 5,
    pressed: opts.pressedId === "START_SELECTED_STAGE",
    ...(opts.fontMetrics ? { fontMetrics: opts.fontMetrics } : {}),
  });
  pushBoxHitRegion(hitRegions, "START_SELECTED_STAGE", padX + halfW + 12, btnY, halfW, 50);
}

interface PauseToggleItem {
  readonly hitId: string;
  readonly label: string;
  readonly enabled: boolean;
}

function drawPauseToggleGrid(
  ctx: CanvasRenderingContext2D,
  padX: number,
  topY: number,
  halfW: number,
  opts: PauseModalOptions,
  hitRegions: HitRegion[],
): void {
  const items: readonly PauseToggleItem[] = [
    { hitId: "TOGGLE_BGM", label: opts.copy.bgmToggle, enabled: opts.save.bgmEnabled },
    { hitId: "TOGGLE_SOUND", label: opts.copy.soundToggle, enabled: opts.save.soundEnabled },
    {
      hitId: "TOGGLE_VIBRATE",
      label: opts.copy.vibrationToggle,
      enabled: opts.save.vibrationEnabled,
    },
    {
      hitId: "TOGGLE_MOTION",
      label: opts.copy.reducedMotionToggle,
      enabled: opts.save.reducedMotion,
    },
  ];

  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    if (!it) continue;
    const col = i % 2;
    const row = Math.trunc(i / 2);
    const tx = padX + col * (halfW + 10);
    const ty = topY + row * 58;
    drawInnerCreamBox(ctx, tx, ty, halfW, 48, 15, it.enabled);
    drawPlainCozyText(ctx, it.label, tx + 12, ty + 24, {
      size: 14,
      color: COZY_TOKENS.colors.facilityName,
      align: "left",
    });
    drawPlainCozyText(
      ctx,
      it.enabled ? opts.copy.stateOn : opts.copy.stateOff,
      tx + halfW - 12,
      ty + 24,
      {
        size: 13,
        color: it.enabled ? COZY_TOKENS.colors.mintLip : COZY_TOKENS.colors.cinnamon,
        align: "right",
      },
    );
    pushBoxHitRegion(hitRegions, it.hitId, tx, ty, halfW, 48);
  }
}

export function drawPauseModal(
  ctx: CanvasRenderingContext2D,
  art: CozyArtRegistry,
  layout: CozyLayoutRects,
  opts: PauseModalOptions,
  hitRegions: HitRegion[],
): void {
  const cardH = opts.inPlayScene ? 364 : 296;
  const frame = drawCozyModalBackdropCard(
    ctx,
    art,
    layout,
    opts.copy.pauseTitle,
    cardH,
    true,
    hitRegions,
    opts,
  );
  const padX = frame.cardX + 18;
  const innerW = frame.cardW - 36;
  const halfW = Math.floor((innerW - 10) / 2);

  drawPauseToggleGrid(ctx, padX, frame.cardY + 42, halfW, opts, hitRegions);

  let curY = frame.cardY + 168;
  drawJellyButton(ctx, {
    x: padX,
    y: curY,
    w: innerW,
    h: 52,
    radius: 18,
    variant: "mint",
    label: opts.copy.resumeGame,
    fontSize: 20,
    strokeWidth: 5.5,
    pressed: opts.pressedId === "PAUSE_RESUME",
    ...(opts.fontMetrics ? { fontMetrics: opts.fontMetrics } : {}),
  });
  pushBoxHitRegion(hitRegions, "PAUSE_RESUME", padX, curY, innerW, 52);

  if (opts.inPlayScene) {
    curY += 64;
    drawJellyButton(ctx, {
      x: padX,
      y: curY,
      w: halfW,
      h: 48,
      radius: 16,
      variant: "honey",
      label: opts.copy.restartStage,
      fontSize: 17,
      strokeWidth: 5,
      pressed: opts.pressedId === "MODAL_RESTART",
      ...(opts.fontMetrics ? { fontMetrics: opts.fontMetrics } : {}),
    });
    pushBoxHitRegion(hitRegions, "MODAL_RESTART", padX, curY, halfW, 48);

    drawJellyButton(ctx, {
      x: padX + halfW + 10,
      y: curY,
      w: halfW,
      h: 48,
      radius: 16,
      variant: "peach",
      label: opts.copy.backToShop,
      fontSize: 17,
      strokeWidth: 5,
      pressed: opts.pressedId === "PAUSE_GO_SHOP",
      ...(opts.fontMetrics ? { fontMetrics: opts.fontMetrics } : {}),
    });
    pushBoxHitRegion(hitRegions, "PAUSE_GO_SHOP", padX + halfW + 10, curY, halfW, 48);
  }
}

export function drawBoxFullModal(
  ctx: CanvasRenderingContext2D,
  art: CozyArtRegistry,
  layout: CozyLayoutRects,
  opts: BoxFullModalOptions,
  hitRegions: HitRegion[],
): void {
  const canCoinRescue = !opts.adProtected && opts.walletCoins >= opts.coinRescueCost;
  const cardH = canCoinRescue ? 304 : 242;
  const frame = drawCozyModalBackdropCard(
    ctx,
    art,
    layout,
    opts.copy.boxFullTitle,
    cardH,
    false,
    hitRegions,
    opts,
  );
  const padX = frame.cardX + 20;
  const innerW = frame.cardW - 40;
  const halfW = Math.floor((innerW - 10) / 2);
  let curY = frame.cardY + 46;

  const primaryLabel =
    opts.adProtected || opts.canFreeRescue ? opts.copy.freeRescue : opts.copy.rescueMoveOut;
  drawJellyButton(ctx, {
    x: padX,
    y: curY,
    w: innerW,
    h: 54,
    radius: 18,
    variant: "mint",
    label: primaryLabel,
    fontSize: 20,
    strokeWidth: 5.5,
    pressed: opts.pressedId === "MODAL_RESCUE_MOVE_OUT",
    ...(opts.fontMetrics ? { fontMetrics: opts.fontMetrics } : {}),
  });
  pushBoxHitRegion(hitRegions, "MODAL_RESCUE_MOVE_OUT", padX, curY, innerW, 54);
  curY += 66;

  if (canCoinRescue) {
    drawJellyButton(ctx, {
      x: padX,
      y: curY,
      w: innerW,
      h: 48,
      radius: 16,
      variant: "honey",
      label: `${opts.copy.rescueMoveOut} ${formatCompactCurrency(opts.coinRescueCost)}`,
      fontSize: 17,
      strokeWidth: 5,
      pressed: opts.pressedId === "MODAL_COIN_RESCUE",
      ...(opts.fontMetrics ? { fontMetrics: opts.fontMetrics } : {}),
    });
    pushBoxHitRegion(hitRegions, "MODAL_COIN_RESCUE", padX, curY, innerW, 48);
    curY += 60;
  }

  drawJellyButton(ctx, {
    x: padX,
    y: curY,
    w: halfW,
    h: 48,
    radius: 16,
    variant: "honey",
    label: opts.copy.restartStage,
    fontSize: 17,
    strokeWidth: 5,
    pressed: opts.pressedId === "MODAL_RESTART",
    ...(opts.fontMetrics ? { fontMetrics: opts.fontMetrics } : {}),
  });
  pushBoxHitRegion(hitRegions, "MODAL_RESTART", padX, curY, halfW, 48);

  drawJellyButton(ctx, {
    x: padX + halfW + 10,
    y: curY,
    w: halfW,
    h: 48,
    radius: 16,
    variant: "peach",
    label: opts.copy.backToShop,
    fontSize: 17,
    strokeWidth: 5,
    pressed: opts.pressedId === "PAUSE_GO_SHOP",
    ...(opts.fontMetrics ? { fontMetrics: opts.fontMetrics } : {}),
  });
  pushBoxHitRegion(hitRegions, "PAUSE_GO_SHOP", padX + halfW + 10, curY, halfW, 48);
}

export function drawStageClearModal(
  ctx: CanvasRenderingContext2D,
  art: CozyArtRegistry,
  layout: CozyLayoutRects,
  opts: StageClearModalOptions,
  hitRegions: HitRegion[],
): void {
  const { summary } = opts;
  const showNext = !summary.isDaily && summary.hasNextStage;
  const frame = drawCozyModalBackdropCard(
    ctx,
    art,
    layout,
    opts.copy.stageClearTitle,
    showNext ? 344 : 284,
    false,
    hitRegions,
    opts,
  );
  const cx = frame.cardX + frame.cardW / 2;

  drawCozyIcon(ctx, "star_award", cx - 64, frame.cardY + 38, 34, {
    lit: summary.starsEarned >= 1,
    dropShadowY: 2,
  });
  drawCozyIcon(ctx, "star_award", cx - 21, frame.cardY + 30, 42, {
    lit: summary.starsEarned >= 2,
    dropShadowY: 2,
  });
  drawCozyIcon(ctx, "star_award", cx + 30, frame.cardY + 38, 34, {
    lit: summary.starsEarned >= 3,
    dropShadowY: 2,
  });

  const stageLabel = summary.isDaily
    ? opts.copy.dailySpecial
    : `第${summary.stageNumber}关 · ${summary.stageTitle}`;
  drawPlainCozyText(ctx, stageLabel, cx, frame.cardY + 94, {
    size: 15,
    color: COZY_TOKENS.colors.facilityName,
  });

  const padX = frame.cardX + 22;
  const innerW = frame.cardW - 44;
  const rewardY = frame.cardY + 114;
  drawInnerCreamBox(ctx, padX, rewardY, innerW, 64, 18, true);

  drawCozyIcon(ctx, "coin", cx - 94, rewardY + 19, 26);
  drawCozyStrokeText(ctx, cx - 36, rewardY + 32, {
    text: `+${formatCompactCurrency(summary.coinsAwarded)}`,
    fontSize: 18,
    strokeWidth: 5,
    ...(opts.fontMetrics ? { fontMetrics: opts.fontMetrics } : {}),
  });

  drawCozyIcon(ctx, "sugar_gem", cx + 22, rewardY + 19, 26);
  drawCozyStrokeText(ctx, cx + 72, rewardY + 32, {
    text: `+${summary.sugarGemsAwarded}`,
    fontSize: 18,
    strokeWidth: 5,
    ...(opts.fontMetrics ? { fontMetrics: opts.fontMetrics } : {}),
  });

  let btnY = rewardY + 84;
  if (showNext) {
    drawJellyButton(ctx, {
      x: padX,
      y: btnY,
      w: innerW,
      h: 54,
      radius: 18,
      variant: "mint",
      label: opts.copy.nextStage,
      fontSize: 20,
      strokeWidth: 5.5,
      pressed: opts.pressedId === "NEXT_STAGE_NOW",
      ...(opts.fontMetrics ? { fontMetrics: opts.fontMetrics } : {}),
    });
    pushBoxHitRegion(hitRegions, "NEXT_STAGE_NOW", padX, btnY, innerW, 54);
    btnY += 64;
  }

  drawJellyButton(ctx, {
    x: padX,
    y: btnY,
    w: innerW,
    h: 48,
    radius: 16,
    variant: showNext ? "honey" : "mint",
    label: opts.copy.backToShop,
    fontSize: 18,
    strokeWidth: 5,
    pressed: opts.pressedId === "PAUSE_GO_SHOP",
    ...(opts.fontMetrics ? { fontMetrics: opts.fontMetrics } : {}),
  });
  pushBoxHitRegion(hitRegions, "PAUSE_GO_SHOP", padX, btnY, innerW, 48);
}
